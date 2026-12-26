import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
  { id: "model-1", ask: "A teammate asks: “Where in its database does the model keep the answers that it gives?” What do you say?", ok: 2, options: [
    o("In its training text, and it copies the sentence that fits best", "It learned from that text, but it does not look up a sentence in it. It writes a new one."),
    o("In a table of questions and answers that the company updates each day", "There is no such table. The answer does not exist before the model writes it."),
    o("Nowhere. It writes each answer new, one likely word after another", "It gives the possible next tokens a probability, samples one, and starts again."),
  ] },
  { id: "model-2", ask: "Your app sorts support mails with a model. The same mail got “refund” yesterday and “delivery” today. What do you try first?", ok: 0, options: [
    o("Set the temperature to 0, if this model lets me change it", "Without random sampling, the same mail nearly always gets the same label."),
    o("Report a bug to the company that makes the model", "It is normal. Both labels were likely, and sampling can pick either one."),
    o("Send the mail again and again, until the model has learned the right label", "A model does not learn while it answers. Each try meets the same model."),
  ] },
  { id: "model-3", ask: "You ask a model how many people work in your own company. It says “about 240”. What do you think of this number?", ok: 1, options: [
    o("It is probably right, because a model would not give a number without a source", "A model gives a number when a number is the likely next token. It needs no source."),
    o("It only sounds normal, so I look the number up in our own list before I use it", "Your company’s numbers are not in the training text or in the prompt."),
    o("It was right once, but it is old, because training ends before we use the model", "Old facts are a real problem, but here the model probably never saw the number at all."),
  ] },
  { id: "model-4", ask: "In a new chat, a user writes: “Make it shorter.” The model answers: “What should I make shorter?” Why?", ok: 1, options: [
    o("The model forgot the text, because the user waited too long", "Time does not matter. The model keeps nothing between two answers, not even for a second."),
    o("The text is in the other chat, and the app did not put it into this prompt", "The model sees only what the app sends with this message."),
    o("The temperature is too low, so the model does not dare to guess", "Temperature changes how the next token is sampled. It does not add the missing text."),
  ] },
  { id: "model-5", ask: "A candidate says: “With temperature 0, the model makes no more mistakes.” What is wrong with this?", ok: 2, options: [
    o("Nothing. The mistakes come from random sampling, and at 0 it is gone", "At 0 you get the most likely token each time. It can still lead to a false answer."),
    o("At 0 the model makes more mistakes, because it can’t try other words", "Less random sampling does not make it less true either. It makes the answers alike."),
    o("The answers become nearly the same, but the same answer can still be false", "Likely is not the same as true, at any temperature."),
  ] },
  { id: "model-6", ask: "A user sees the answer appear word by word and asks why it does not come all at once. What is the true reason?", ok: 0, options: [
    o("The model really picks one token after another, so the end does not exist yet", "Each new token depends on the text before it."),
    o("The app makes it slow on purpose, so that it looks like a person who types", "The app can show words as they come, but the model itself writes in this way."),
    o("The model has the whole answer ready, and the network sends it one token at a time", "No finished answer waits anywhere. The next token is picked when the model gets there."),
  ] },
  { id: "model-7", ask: "A candidate explains: “The same question gets two answers because the model learned something in between.” What is the better explanation?", ok: 1, options: [
    o("Two different models answered, because big companies run many of them", "This is not needed. One model gives different answers to the same text."),
    o("Several next words are likely, and one is picked at random", "This is sampling. The first different token already leads to a different answer."),
    o("The model checks its first answer and then writes a better second one", "It does not know its earlier answer. Nothing stays between two calls."),
  ] },
  { id: "model-8", ask: "You build a chat for a bank. It must use the customer’s name in each answer. What does your app have to do?", ok: 2, options: [
    o("Tell the model the name in the first message, because it then knows the customer", "The model keeps nothing. In the next call, the name is gone."),
    o("Train the model with the names of all customers before the launch", "Training is slow, and new customers come every day. There is a much simpler way."),
    o("Save the name in the app, and put it into the prompt of every call", "The model sees only the prompt, so the name must be in each one."),
  ] },
  { id: "model-9", ask: "Which of these jobs is the riskiest for a model that gets only the question?", ok: 0, options: [
    o("Tell a customer when our shop in Pune closes today", "This fact is not in its training text. It would write a time that only sounds normal."),
    o("Write a friendly thank-you message for a customer who bought a lamp", "Many such messages are in the training text, and no private fact is needed."),
    o("Explain in two sentences what a guarantee is, for a customer who asks", "This is explained in many texts, so the likely words are mostly true."),
  ] },
];
