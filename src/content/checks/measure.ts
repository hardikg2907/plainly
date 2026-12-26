import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "measure-1", ask: "A teammate changed the search and shows you four questions that now work. They want to ship. What do you ask for?", ok: 1, options: [
    o("Four more good examples, so that the proof is stronger", "You can find good examples for every search, also for a worse one."),
    o("The result of old and new on the same fixed list of questions", "Only then can you see what got better and what got worse."),
    o("A demo for the team, so that everybody can try some questions", "This is useful, but nobody counts, and each person tries other questions."),
  ] },
  { id: "measure-2", ask: "Your app sends five pages to the model. Which score fits your search best?", ok: 0, options: [
    o("How often the right page is in the top 5", "This is recall@5. It counts exactly what the model gets to see."),
    o("How often the right page is at rank 1, and nothing else", "Too strict. The model also sees ranks 2 to 5."),
    o("How often the right page is somewhere in the top 100", "Too easy. Rank 60 never reaches the model."),
  ] },
  { id: "measure-3", ask: "The total goes from 70% to 80%. Questions about invoices fall from 90% to 60%, and half of your customers ask about them. What do you do?", ok: 2, options: [
    o("Ship it, because the total is what counts in the end", "The total hides that half of your customers get worse results."),
    o("Remove the invoice questions from the test, because they confuse the total", "Then the test can’t warn you any more. The customers still have the problem."),
    o("Don’t ship it yet, and find out why invoices got worse", "A group that matters has a large regression. The total did not show it."),
  ] },
  { id: "measure-4", ask: "A teammate writes 40 test questions. They copy sentences from the help pages and put a question mark after them. What is the problem?", ok: 0, options: [
    o("Real customers use other words, so the test is too easy", "Collect questions from real customers, and mark the right page for each."),
    o("40 questions are too few, so you can’t start with them", "30 to 50 are a good start. The problem is where they come from."),
    o("The pages must be secret, or the search will learn them", "Search does not learn from the test. The questions are just not real."),
  ] },
  { id: "measure-5", ask: "Search finds the right page 95% of the time. But users still complain about wrong answers. What do you test next?", ok: 1, options: [
    o("The search again, with more questions, because 95% can’t be true", "It can be true. The search may be fine, and the mistake comes later."),
    o("The answers: is every claim on the page that the model got?", "The model can misread the right page. A search test never sees this."),
    o("The speed, because slow answers often feel wrong to users", "Speed matters, but the users say that the answers are wrong."),
  ] },
  { id: "measure-6", ask: "You test the old search with last month’s questions and the new one with this month’s questions. The new one wins. What do you say?", ok: 2, options: [
    o("Good, because new questions are closer to what customers ask now", "They are. But then both searches must answer the same new questions."),
    o("Good, as long as both lists have the same number of questions", "The same number is not enough. One list can be easier than the other."),
    o("This proves nothing, because the questions are different", "Use one list for both, so that only the search is different."),
  ] },
  { id: "measure-7", ask: "Two searches both have the right page in the top 3 for 34 of 38 questions. In search A it is mostly at rank 1, in search B mostly at rank 3. Which score shows this?", ok: 1, options: [
    o("Recall@3, because it looks at the top 3 results", "It is the same for both. It does not care about the rank in the top 3."),
    o("MRR, because it gives more points for a better rank", "Rank 1 gets 1 point, and rank 3 gets only 1/3."),
    o("Faithfulness, because it shows which search is more honest", "This checks the answers, not the ranks of the pages."),
  ] },
  { id: "measure-8", ask: "A customer finds a wrong answer, and you repair it today. What do you also do, so that it does not come back unnoticed?", ok: 0, options: [
    o("Add this question to the test set, and run it after every change", "From now on, the test catches this regression when it returns."),
    o("Write a rule about this one question into the prompt", "This may help today. But nobody notices when a later change breaks it."),
    o("Ask the customer to write again if the mistake returns", "Then a customer finds the mistake again, and not you."),
  ] },
  { id: "measure-9", ask: "Your test set has 80% questions about codes. In the real app, 1 of 10 customers asks about a code. The new search wins the test. Is it better for customers?", ok: 2, options: [
    o("Yes, because a win in a fixed test is a win for everybody", "The test counts codes much more than your customers do."),
    o("No, because a test with so many codes always gives a wrong result", "The results for each group are fine. Only the total has the wrong mix."),
    o("Not sure yet. I count the groups again with the real mix", "The winner can change when plain questions count more."),
  ] },
];
