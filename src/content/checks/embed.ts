import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "embed-1", ask: "A customer writes “The box came broken”. The right page is called “Damaged deliveries”. Can vector search find it?", ok: 1, options: [
    o("No, because the question and the title have no word in common", "This would stop keyword search. Vector search does not compare words."),
    o("Yes, because both texts mean nearly the same and land close together", "Similar meanings get similar embeddings."),
    o("Only if somebody adds the word “broken” to the page first", "This is a trick for keyword search. Here the meaning is enough."),
  ] },
  { id: "embed-2", ask: "Search gives its best page a score of 0.52. A teammate says: “Only half right, so throw it away.” What do you answer?", ok: 2, options: [
    o("Agree, because a right page should have a score close to 1", "In our lesson, the right page won with a score far below 1."),
    o("Agree, because 0.52 means that 48% of the words are missing", "The score does not count words. It says how close two meanings are."),
    o("Compare it with the other pages first. It may be far ahead of them", "A score says little alone. What counts is that the right page is clearly ahead."),
  ] },
  { id: "embed-3", ask: "A new embedding model is out. A teammate switches the queries to it today, and wants to do the pages next month. Both models give vectors with the same number of dimensions. What happens until then?", ok: 0, options: [
    o("Search returns wrong pages, and no error message tells you", "Queries and pages stand on two different maps."),
    o("Search gets a little better now, and much better next month", "The better model does not help while the pages have vectors from the old one."),
    o("Search stops with an error, so somebody will notice it quickly", "The vectors have the same length, so the comparison still runs. It is just wrong."),
  ] },
  { id: "embed-4", ask: "Somebody changes the text of one help page. What must your vector search do?", ok: 1, options: [
    o("Nothing, because the page keeps its title and its place in the list", "The embedding comes from the text. The old vector stands for the old text."),
    o("Embed this page again, and save the new vector", "Only this page changed, so only its vector is out of date."),
    o("Embed all pages again, because one change moves the whole map", "Each page gets its own vector. The others do not change with this one."),
  ] },
  { id: "embed-5", ask: "A candidate says: “For each query, I send all pages and the query to the embedding model.” What would you change?", ok: 0, options: [
    o("Embed the pages once, before. For a query, embed only the query", "The vectors of the pages stay the same until a page changes."),
    o("Send the pages one after another, because the model reads only one at a time", "It would still repeat the same work for every query."),
    o("Send only the titles of the pages, because the full texts take too long", "Then the meaning of the text is lost. The work must only happen earlier."),
  ] },
  { id: "embed-6", ask: "Your team saves vectors from two embedding models in one table. What do you ask for first?", ok: 2, options: [
    o("The average of the two vectors for each page, so that both models count", "The dimensions of the two models do not mean the same, so an average means nothing."),
    o("The longer vector for each page, because it has more information", "Then some pages would use one map and some the other. They can’t be compared."),
    o("The name of the model next to each vector", "So each query is compared only with pages from the same model."),
  ] },
  { id: "embed-7", ask: "You open the table and see the vector of one page. Your boss asks which dimension stands for “delivery”. What do you say?", ok: 1, options: [
    o("The first one, because the most important topic comes first", "No dimension stands for a topic with a name."),
    o("None of them. Only the whole vector says where the text belongs", "One dimension alone has no meaning that we can read."),
    o("The largest one, because the page talks mostly about delivery", "A large number does not stand for a frequent word."),
  ] },
  { id: "embed-8", ask: "Your vector search always returns the top 3 pages. A customer asks about the weather, and three help pages come back. What does this tell you?", ok: 2, options: [
    o("The embedding model is broken, because no page is about the weather", "It works as built. It returns the nearest neighbours, also when none is near."),
    o("The pages have something about the weather in them that nobody noticed", "Nearest does not mean near. The scores are probably low."),
    o("Search returns the nearest pages, even if none of them fits", "So look at the scores, or let the model say that it does not know."),
  ] },
  { id: "embed-9", ask: "A candidate says: “Vector search counts the words that the query and the page share.” How do you correct this?", ok: 0, options: [
    o("It compares two vectors that stand for the meaning", "This is why it can find a page that shares no word with the query."),
    o("It counts them too, but rare words get more points than others", "It does not count words at all. It compares meaning."),
    o("It asks a language model to read each page and choose the best one", "This would be very slow. The pages were embedded before."),
  ] },
];
