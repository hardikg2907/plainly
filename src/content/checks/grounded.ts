import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "grounded-1", ask: "A hotel assistant gives a wrong time for breakfast. The search did not find the page “Breakfast”. What do you repair first?", ok: 1, options: [
    o("The prompt. I add the instruction to answer only from the pages", "It may stop the wrong answer. But the guest still gets no right one."),
    o("The search. The right page never reached the model", "It is the first place that broke. Nothing after it can bring the page back."),
    o("The model. A larger one reads the pages with more care", "The right page was not there, so there was nothing to read with care."),
  ] },
  { id: "grounded-2", ask: "An answer names a price and quotes a sentence for it. Your code finds this sentence on a page from the prompt. What do you still not know?", ok: 1, options: [
    o("If the model made the sentence up", "It did not. Your code has just found it on the page."),
    o("If the sentence backs up the price", "A real sentence can be about something else. Someone has to read the two together."),
    o("If the page with the sentence was sent to the model", "It was. Your code looked only in the pages from the prompt."),
  ] },
  { id: "grounded-3", ask: "You make the instruction for “I don’t know” stricter. The wrong answers fall from 12 to 4 of 100. What do you look at before you ship it?", ok: 0, options: [
    o("How many good questions now get “I don’t know”", "A strict instruction can also refuse questions that the pages answer. You need both numbers."),
    o("Nothing more, because fewer wrong answers are always better", "An assistant that refuses everything has no wrong answers, and it helps nobody."),
    o("If an even stricter instruction brings the 4 down to 0", "Perhaps it does. But first you must know what it costs."),
  ] },
  { id: "grounded-4", ask: "You test 1,000 questions, and the right page is always in the prompt. With 3 pages in the prompt, 90% of the answers are right. With 15 pages, it is 82%. What do you do?", ok: 2, options: [
    o("I send 15 pages, because more text means more knowledge", "The test says the opposite. The other 12 pages did not help."),
    o("I repair the search, because it got worse with 15 pages", "The right page was in the prompt both times. So the search is not the reason."),
    o("I send 3 pages, because the others get in the way", "The right page was there both times. Only the pages around it changed."),
  ] },
  { id: "grounded-5", ask: "You ask one question 20 times, with the right page and 11 others in the prompt. 9 answers are wrong. With only the right page, all 20 are right. What do you conclude?", ok: 1, options: [
    o("The right page is unclear, so somebody must write it again", "Alone, the page led to 20 right answers. Its text is clear enough."),
    o("The other pages got in the way, so I send fewer", "Only the number of pages changed, and the answers became right."),
    o("The model is too weak for this question, so I need a larger one", "It answered the same question 20 times without a mistake."),
  ] },
  { id: "grounded-6", ask: "Your assistant says “I don’t know” to 30 of 100 customers. A teammate wants to remove the instruction that allows this. What do you check first?", ok: 0, options: [
    o("For how many of the 30 the prompt had the answer", "Only these are wrong refusals. For the others, “I don’t know” was honest."),
    o("If the assistant of another shop says it less often", "Their pages and their customers are different. This tells you nothing about your 30."),
    o("Nothing. 30 are too many, so the instruction has to go", "If the pages don’t have the answers, the model will then make some up."),
  ] },
  { id: "grounded-7", ask: "A candidate says: “When an answer is wrong, I improve the prompt first, because that is quick.” What is missing?", ok: 0, options: [
    o("They must first see if the right page was found", "If it was not, the best prompt can’t give the right answer."),
    o("They must first try a larger model, because prompts change little", "A larger model has the same problem when the page is missing."),
    o("Nothing. A good prompt also helps when the page is missing", "It can make the model say “I don’t know”. The customer still has no answer."),
  ] },
  { id: "grounded-8", ask: "A customer asks if Deskly repairs chairs from other shops. No help page says anything about this. Which answer do you want from the assistant?", ok: 2, options: [
    o("“No, we don’t repair them.” Our pages would say so if we did", "A missing text is not a no. Perhaps nobody has written it down yet."),
    o("“Yes, this is possible.” We sell spare parts, so it is likely", "Likely is not true. The customer may send a chair that nobody repairs."),
    o("“I can’t find this in our pages.” And a way to reach a person", "This is honest, and the customer can still get an answer."),
  ] },
  { id: "grounded-9", ask: "An LLM judge checks an answer: every claim is on the page. But the customer says that the price is wrong, because the page is from last year. What do you say?", ok: 1, options: [
    o("The check failed, because it must also notice wrong prices", "It compares the answer with the page. It can’t know that the page is old."),
    o("The check is right, and the page has to be updated", "The answer says exactly what the page says. So the mistake is on the page."),
    o("The prompt needs an instruction to use only new facts", "The model can’t see that a price is old. It only has this page."),
  ] },
];
