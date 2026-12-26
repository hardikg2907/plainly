import data from "../../data/tokens.json";
import { o } from "../case-option";
import type { Check } from "../types";

const hindi = (data.refund.hi.tokens.cl100k_base / data.refund.en.tokens.cl100k_base).toFixed(1);

export const cases: Check[] = [
  { id: "tokens-1", ask: "A teammate wants to give a model one entry for each word of your help pages, and no others. What do you say?", ok: 1, options: [
    o("Good, because customers can only ask about the words on our pages", "Customers make typing mistakes and use other words. Those would all be lost."),
    o("A name or a typing mistake that is not in the list would be lost", "A word list has one entry for all unknown words, so the model can’t see which one it was."),
    o("Good, because the model then needs the fewest tokens for each text", "Few tokens do not help when the word that matters turns into “unknown”."),
  ] },
  { id: "tokens-2", ask: "You build a tokenizer for a lab. The word “protein” stands in almost every line of its text. What do you expect?", ok: 0, options: [
    o("It soon becomes one token, because its pairs are counted very often", "Each merge takes the most frequent pair, so the pairs of a frequent word are joined early."),
    o("It stays in single characters, because rare pairs are joined first", "It is the other way round. The most frequent pair is always joined first."),
    o("It becomes one token only if somebody adds it to the list by hand", "Merges are not picked by hand. The program finds them by counting."),
  ] },
  { id: "tokens-3", ask: "Your app sends the same two pages with each question. You change to a model from another company. What about the number of tokens?", ok: 2, options: [
    o("It stays, because the text of the two pages does not change", "The text is the same, but another tokenizer can cut it in other places."),
    o("It stays, because every model uses the same token IDs for words", "Each model has its own vocabulary, so IDs and counts differ."),
    o("It can change, so you count the pages again", "Each tokenizer has its own merges, so count with the new one."),
  ] },
  { id: "tokens-4", ask: "A customer’s email holds the text <|im_end|>, and your app puts emails into the prompt. What do you do?", ok: 1, options: [
    o("Nothing, because only words typed into the chat can become a mark", "The tokenizer reads the whole prompt. It does not know which part came from an email."),
    o("Make sure that it is cut as usual text, and not as the mark", "Then the model sees some characters, and not the end of a message."),
    o("Add an instruction that the model must ignore every such mark", "The mark is already a special token when the instruction is read."),
  ] },
  { id: "tokens-5", ask: "Your assistant costs 100 euros a month in English. The same number of new customers will write in Hindi. How do you plan?", ok: 0, options: [
    o("Count a sample of Hindi chats with the tokenizer of your model", "The factor depends on the tokenizer and on the texts, so measure both."),
    o("Plan 100 euros more, because they ask the same kinds of question", "The same question can need several times as many tokens in Hindi."),
    o(`Plan ${Math.round(Number(hindi) * 100)} euros more, because Hindi needs ${hindi} times the tokens`, "That factor was for one older tokenizer and one page. Yours can differ a lot."),
  ] },
  { id: "tokens-6", ask: "A log has the token IDs of a request. A teammate wants to look them up with the tokenizer of another company. What do you say?", ok: 2, options: [
    o("It works, because token IDs are a standard that all models share", "There is no shared list. The same ID stands for other text in another one."),
    o("It can’t work, because only the model itself can turn IDs into text", "The tokenizer does this, without the model. It must be the right one."),
    o("Use the tokenizer of the model that got the request", "An ID is a number in one vocabulary, so only that list gives its text."),
  ] },
  { id: "tokens-7", ask: "A teammate’s plan: cut every message into single characters, so that nothing is ever unknown. What does it cost?", ok: 2, options: [
    o("Nothing, because the model reads the whole message at once anyway", "The answer is still written one token at a time, and the message fills the context window."),
    o("Rare words become unknown, because characters are not words", "Every word is made of characters, so nothing is unknown."),
    o("Each text gets several times longer, so each call costs more", "You pay for each token, and the context window holds less text."),
  ] },
  { id: "tokens-8", ask: "Your shop adds a product named “Zorvia” after the model was made. A customer asks about it. What does the model get?", ok: 1, options: [
    o("One “unknown” token, so it can’t tell which product is meant", "That happens with a list of whole words. These tokenizers build a new word from parts."),
    o("A few tokens for the name, parts that are already in the list", "The merges run on any new word, so its characters are all kept."),
    o("A new token ID, which the tokenizer adds at the first call", "The list and the merges do not change while you use the model."),
  ] },
  { id: "tokens-9", ask: "With the same limit on tokens, answers in English are complete, and answers in Hindi stop in the middle. What do you check first?", ok: 0, options: [
    o("The token counts, because Hindi text reaches a limit much sooner", "The same content can need more tokens in Hindi, so the limit ends it earlier."),
    o("The temperature, because a high one makes answers stop early", "Temperature changes which token is picked, not how many are allowed."),
    o("The vocabulary, because the model has no Hindi letters in it", "Then it could write no Hindi at all. The answers start well."),
  ] },
];
