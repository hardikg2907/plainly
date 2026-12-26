import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "chat-1", ask: "A phone shop assistant uses the last message as its query. A customer asks about a charger, and then writes “Does it work abroad?”. What goes wrong?", ok: 1, options: [
    o("The model forgets the charger, so it can’t write an answer", "The model can get the whole chat. The trouble is earlier, at the search."),
    o("The search can’t know that “it” is the charger", "The last message does not name the product, so the search has no word for it."),
    o("The search needs a longer message before it can give a result", "A short message gives a list too. It may just be the wrong one."),
  ] },
  { id: "chat-2", ask: "A teammate says: “Just make the whole chat the query. Then nothing is missing.” Which chat would you show them?", ok: 2, options: [
    o("A chat with one topic, where the customer asks a short follow-up", "Here the whole chat helps, because it brings the topic back."),
    o("A chat with only one message, about a late parcel", "With one message, both ways send the same text to the search."),
    o("A long chat about a sofa that ends with a question about invoices", "The many words about the sofa can pull the search away from invoices."),
  ] },
  { id: "chat-3", ask: "An assistant uses query rewriting. Where does the call to the rewrite model belong?", ok: 0, options: [
    o("Before the search, because the search needs its query", "The standalone question is the query, so it must be ready first."),
    o("After the search, to sort the found pages by the whole chat", "This is the job of a reranker. The right chunk may not be among the found ones."),
    o("After the answer, to check that it fits the chat so far", "A check of the answer can’t bring a missed page into the prompt."),
  ] },
  { id: "chat-4", ask: "A customer’s first message is “How do I cancel an order?”. Your app has a rewrite step. What should it do?", ok: 1, options: [
    o("Rewrite it anyway, so that all messages take the same path", "There is nothing to add from a chat, and the model could still change it."),
    o("Send it to the search as it is, with no rewrite call", "No earlier message exists. So the call adds latency and can only do harm."),
    o("Ask the customer for more words before the first search", "The message is clear. The customer should get an answer."),
  ] },
  { id: "chat-5", ask: "A rewrite of “Is it in stock?” reads “Is the oak desk with the drawer in stock?”. The chat never said anything about a drawer. What happened?", ok: 2, options: [
    o("The model copied the message, so the query has no topic", "The message was changed, and it now names a product."),
    o("The search added words from the pages that it found", "The search only reads the text. It does not write it."),
    o("The model added a detail that the chat does not have", "This is a hallucination, and the search now looks for a drawer. The instruction is to use only facts from the chat."),
  ] },
  { id: "chat-6", ask: "The customer writes “And for invoice INV-88?”. The rewrite says “What is the status of my invoice?”. Which guard helps here?", ok: 0, options: [
    o("Code sees that INV-88 is gone, and uses the message", "A lost code is something that code can find for sure."),
    o("A higher temperature, so that the model tries other words", "More luck in the words gives more changes, not fewer."),
    o("A rule that the rewrite must be longer than the message", "This rewrite is longer, and it still lost the number."),
  ] },
  { id: "chat-7", ask: "Your code check of the rewrite passes on every chat in the log. A teammate says: “So the rewrites are right.” What do you say?", ok: 1, options: [
    o("Agreed, because a rewrite with all its codes is a good one", "A rewrite can copy the message, or ask another question, and lose no code."),
    o("No. The check sees only lost codes, so I read some rewrites", "A copy of “What do I do now?” passes, and the query still has no topic."),
    o("No. The check is useless, so I remove it from the code", "It catches one real fault for almost no cost. It is just not enough."),
  ] },
  { id: "chat-8", ask: "To save money, a team calls the rewrite model only for messages with “it” or “that”. Which follow-up question slips through?", ok: 2, options: [
    o("“Can I pay it in parts?”", "This has “it”, so the rule calls the model."),
    o("“Is that also true for sofas?”", "This has “that”, so the rule calls the model."),
    o("“What are the other colours?”", "It needs the product from the chat, but it has no word of the rule."),
  ] },
  { id: "chat-9", ask: "You add query rewriting. How do you find out if it helps your assistant?", ok: 0, options: [
    o("Compare recall@3 on real follow-up questions, before and after", "The same questions show what got better, and what got worse."),
    o("Read three good rewrites, and show them to the team", "A few chosen examples can be found for almost every change."),
    o("Count how many messages the model made longer", "A longer question is not a better one. It must find the right page."),
  ] },
];
