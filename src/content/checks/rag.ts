import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "rag-1", ask: "Deskly added pickup in a store last week. The assistant tells a customer that this does not exist. What is the most likely reason?", ok: 1, options: [
    o("The assistant reads our website only once a month", "A model by itself does not visit websites. It knows its training and what you send."),
    o("Nobody put the new page into the prompt, so it wrote what sounds likely", "The new page is not in its training, so it must come with the prompt."),
    o("It read the new page, but it trusts its training more than our pages", "This can happen, but not often. In our test, nearly all answers followed the page in the prompt."),
  ] },
  { id: "rag-2", ask: "A teammate wants to buy access to a much larger model, so that the wrong refund days stop. What do you say?", ok: 0, options: [
    o("First send the refund page with the question. The fact is missing, not the size", "A larger model has not read Deskly’s own pages either."),
    o("Good idea. A larger model has read more texts, so it will know our rules by itself", "However much it has read, your own rules are not in there."),
    o("First tell the model to be careful. Then buy the larger one if that does not help", "Being careful adds no fact. The model still has not seen the page."),
  ] },
  { id: "rag-3", ask: "Your system prompt says: “If the page has no answer, say that you don’t know.” Your boss asks if wrong answers are now impossible. What do you say?", ok: 2, options: [
    o("Yes, because a model always follows an instruction that stands in the prompt", "In our test the model had this instruction, and some answers still named a time."),
    o("Yes, as long as the instruction is the first sentence and in clear words", "A good place helps, but an instruction in a prompt is never a guarantee."),
    o("No, only fewer. We also show the source and test the search", "The instruction helps, and the other two catch what is left."),
  ] },
  { id: "rag-4", ask: "A law firm has 60,000 pages. A teammate wants to send all of them with each question. What is your strongest reason against it?", ok: 1, options: [
    o("The model would learn the pages, and then other firms could ask for them", "A model does not learn from your calls. This is not the reason."),
    o("They don’t fit into one prompt, and we would pay for all of them each time", "Each model has a context window with a limit, and you pay for every token. In a very long prompt, a model can also miss a fact."),
    o("The model can only read one page in each call, so the others are ignored", "A prompt can hold many pages, up to the limit of the model."),
  ] },
  { id: "rag-5", ask: "The assistant gave a wrong answer about the guarantee. In the log you see that search sent the page “Gift cards”. Where do you start?", ok: 0, options: [
    o("With the search, because the right page never reached the model", "The answer can only be as good as the page that was found."),
    o("With the prompt, because its instructions were not strict", "Stricter instructions do not bring the missing page into the prompt."),
    o("With the page “Gift cards”, which needs the rule too", "Then you would copy each rule onto every page. The right page exists already."),
  ] },
  { id: "rag-6", ask: "A candidate says: “The model gave a wrong price because it is broken.” What is a more likely explanation?", ok: 2, options: [
    o("It read our price, but numbers often change by mistake while the model writes", "Mostly the price was never in the prompt, so there was nothing to change."),
    o("It has our price in its training text, but it could not find it in time", "Your own prices are not in there. And a model does not search its training."),
    o("It never saw our price, so it wrote one that sounds likely", "This is a hallucination: what a model does when a fact is missing."),
  ] },
  { id: "rag-7", ask: "A candidate says: “I give the model our page, and it answers from it. That is RAG.” They have 2,000 pages. Which step did they leave out?", ok: 1, options: [
    o("Training the model on the 2,000 pages, so that it can read this one", "A model can read any text in the prompt. It needs no training for that."),
    o("Searching for the page that fits the question", "Retrieval, the first word in RAG, is this step."),
    o("Asking the model which of the 2,000 pages it would like to read", "The model does not know your pages, so it can’t choose one."),
  ] },
  { id: "rag-8", ask: "A small shop has five short help pages. The owner asks for a system that searches them. What do you suggest?", ok: 2, options: [
    o("Build the search, because a model can read only one page in each call", "A prompt can hold many pages. Five short ones are far below the context window."),
    o("Build the search, because without it the model answers from its training", "It answers from whatever is in the prompt. Search only chooses what goes in."),
    o("Send all five pages with each question, and build no search yet", "Search helps when the pages don’t fit or cost too much. Here they fit."),
  ] },
  { id: "rag-9", ask: "An answer about refunds sounds very sure. A teammate says: “Then it must be right.” What do you do?", ok: 0, options: [
    o("Look at the source page first, because the tone of an answer shows nothing", "Wrong answers come in the same sure tone as right ones."),
    o("Agree, because a model sounds unsure when it does not know", "In our test, it named 30 days as if this were a fact."),
    o("Ask the model if it is sure, and trust a yes", "It answers with likely words again. That is not a check."),
  ] },
];
