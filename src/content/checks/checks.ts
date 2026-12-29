import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "checks-1", ask: "Your feature drafts a short email for each late order. There is no one right text. How do you start to test it?", ok: 0, options: [
      o("Write yes-or-no questions about what each draft must hold", "Each question names one thing that must be there, such as the new date. Then a fail says what to repair."),
      o("Keep the best draft, and fail each draft that differs from it", "Many different drafts are fine. Exact text fails nearly all of them."),
      o("Ask a model for one score from 1 to 10 for each of the drafts", "A score does not say which part of a draft was wrong."),
    ] },
    { id: "checks-2", ask: "A reply must give the price that the order shows. Which grader do you try first?", ok: 1, options: [
      o("A model, as it can read the order and the reply together", "A model can, but it costs money for each reply and makes mistakes. Code can compare the two numbers."),
      o("Code that looks for the price of the order in the reply", "The price is a number that code can find, and the order holds the right one."),
      o("A person, as money matters too much to leave to a program", "A person is slow and costly. A rule can name this failure, so code can check every reply."),
    ] },
    { id: "checks-3", ask: "A check that fails the word “urgent” also fails a good reply: “This is not urgent.” You skip sentences with “not”. What can now slip through?", ok: 2, options: [
      o("Nothing, as a sentence with “not” says the opposite", "A “not” can stand in another part of the sentence, as in “Do not wait, this is urgent.”"),
      o("Only replies that are longer than your limit of words", "The new rule is about words, not length. It says nothing about long replies."),
      o("A bad sentence that happens to hold a “not”", "The rule skips the whole sentence, so a failure in it goes unseen. Count the catches of that failure before and after."),
    ] },
    { id: "checks-4", ask: "A check fails 30 bad replies. In 20 of them, it stopped at a word that was fine, and the fault was elsewhere. What do you report?", ok: 1, options: [
      o("That it catches all 30, as each one of them is bad", "For 20 it was luck. On other replies, that word may not come with a fault."),
      o("That it finds the fault in 10, and fails 20 by chance", "Only a fail for what is wrong tells you what the check can see."),
      o("That it is useless, as it is wrong in most of its fails", "It finds 10 faults for the right reason. Keep it if the good replies that it fails are few."),
    ] },
    { id: "checks-5", ask: "Customers start to ask about a new product, and no case or check covers it. Who grades the first replies?", ok: 0, options: [
      o("A person, as nobody knows yet how these replies fail", "New things go to a person. Then you write checks for the failures that they find."),
      o("The code checks that you have, as they run on every reply", "They look for old failures. A new kind can pass all of them."),
      o("A model, as it can read about anything that you ask", "A model has not been tested on this product, and nobody has told it what fails."),
    ] },
    { id: "checks-6", ask: "Your rubric says: “Tone: 1 to 5.” Two people mark 20 replies and give the same mark on only 8. What do you do first?", ok: 2, options: [
      o("Take the mean of their two marks for each reply", "The mean hides that they disagree. It does not make the next mark clearer."),
      o("Add a sixth step, so that the middle can be split in two", "More steps make neighbours even harder to tell apart."),
      o("Give each step a rule, or ask one yes-or-no question", "A scale works only with a rule for each step. A yes or no has no middle to argue about."),
    ] },
    { id: "checks-7", ask: "After a change, the share of replies that pass all criteria stays at 90%. The share for “promises only what the page gives” fell. What do you say?", ok: 1, options: [
      o("Ship it, as the total stayed where it was before", "The total can stay while one part gets worse. Customers may now get false promises."),
      o("Read the replies that now fail the promise question", "A share for each criterion shows which part got worse. Read those replies before you ship."),
      o("Ignore it, as one criterion is only a small part of all", "A false promise can cost much, even when the other criteria pass."),
    ] },
    { id: "checks-8", ask: "Your check finds 19 of 20 faults that you planted in good replies. A manager says it is ready. What do you say?", ok: 2, options: [
      o("Yes, as 19 of 20 is as good as a check gets", "You chose the faults. A check that looks for them will find most of them."),
      o("Yes, if the check also runs fast on every reply", "Speed does not show what the check can see."),
      o("Not yet: real failures may look different", "Planted faults show what you thought of. Real ones can be of other kinds."),
    ] },
    { id: "checks-9", ask: "You need to grade 500 replies on “does it answer the question?”. Code can’t tell. What do you do?", ok: 0, options: [
      o("Test a model on replies with known grades, then use it", "A model can judge meaning. Its verdicts are only worth as much as its test."),
      o("Use a model, and trust its verdicts as they come out", "A model can be wrong, and you don’t know how often until you test it."),
      o("Count the words that each reply shares with the question", "Shared words say that two texts are alike, not that one answers the other."),
    ] },
];
