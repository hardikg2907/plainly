import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "call-1", ask: "Deskly’s assistant must never promise a delivery date. Where does your code put this instruction?", ok: 0, options: [
      o("In `system`, so each request holds it", "It is a standing instruction of your app, and the system prompt holds those. It goes with every request."),
      o("In one first message, with the role `user`", "That role says that the customer wrote it. Your app and your customer should not speak with one voice."),
      o("In a separate call, once, when the app starts", "The API keeps nothing by default. The next request knows nothing of that call."),
    ] },
    { id: "call-2", ask: "Each night, a job writes a short summary of 400 tickets. All calls return status 200, and some summaries miss their end. How does your code find them?", ok: 1, options: [
      o("By the status, which is 206 for a part of an answer", "A cut answer also comes with status 200. The status says that the call worked, not that the answer is whole."),
      o("By the stop reason, which is `max_tokens` for these", "The reply says why the model stopped. For a cut answer, it says that the limit was reached."),
      o("By the input tokens, which are the highest for these", "Input tokens count what you sent. A long ticket can still get a whole, short summary."),
    ] },
    { id: "call-3", ask: "Your app writes a long product text from a system prompt of three sentences and one short line, 10,000 times a day. The bill is too high. What lowers it most?", ok: 2, options: [
      o("A shorter line of input for each product", "The line is short already. Most tokens of each call are in the answer."),
      o("A shorter system prompt, of two sentences", "That saves some input, but the long answer is most of the tokens, and each one costs more."),
      o("Shorter texts from the model", "The answer is most of each call, and an output token costs more than an input token."),
    ] },
    { id: "call-4", ask: "A customer gave the order number in turn 1. Your app sends the system prompt and the last two turns. In turn 10, the customer asks what the number was. What happens?", ok: 1, options: [
      o("The API looks it up in the first call of this chat", "By default the API keeps nothing from an earlier call. The model reads only this request."),
      o("The model can’t know it, as the request lacks it", "Turn 1 is not among the messages, so the model may say that it does not know, or make a number up."),
      o("The model knows it, as it read turn 1 in this chat", "The model is stateless. What it read in an earlier call is gone."),
    ] },
    { id: "call-5", ask: "Your code shows the text of the first part of each reply. A teammate switches thinking on, for better answers. What must your code do now?", ok: 2, options: [
      o("Show the second part, where the answer now stands", "A reply can have one part or several, and a place can change. Then you show the wrong part, or none."),
      o("Show all parts in their order, so none is lost", "Then the customer reads the thinking of the model too. It is not the answer."),
      o("Show each part whose type is `text`", "The type says what a part is, wherever it stands in the list."),
    ] },
    { id: "call-6", ask: "A teammate’s phone app calls the model API directly, with your company’s key inside the app. What do you say?", ok: 0, options: [
      o("Someone can read it. Let the app call your server", "A key that ships with an app can be taken out. Your server holds it, and the app never sees it."),
      o("It is safe, as nobody can read the code of an app", "Anybody who has the app has its files, and can take a text such as a key out of them."),
      o("Send the key only with the first call of a chat", "Each call needs the key, and it still ships inside the app."),
    ] },
    { id: "call-7", ask: "Your code shows an answer only when the stop reason is `end_turn`. The provider adds a new stop reason. What happens to replies that have it?", ok: 2, options: [
      o("They go to customers, as their status is 200", "Your code asks for `end_turn`, not for the status. The new value is not `end_turn`."),
      o("The call fails with an error until you change the code", "A stop reason is a field of a successful reply. The API raises no error because of your code."),
      o("They are held back, and you can handle them later", "Only the accepted reason reaches a customer. A new value falls outside it, and you can log it and decide."),
    ] },
    { id: "call-8", ask: "Your system prompt holds 30 help pages, and most chats have three short turns. Which change lowers the input most?", ok: 0, options: [
      o("Send only the pages that the question needs", "The pages are far the largest part of each call. Send the few that the question needs, next to it."),
      o("Drop the oldest turn of each chat from the request", "A short turn is a small part next to 30 pages, and dropping it loses what the customer said."),
      o("Ask the model for shorter answers", "That lowers the output, and a little of the next input. The 30 pages still go in each time."),
    ] },
    { id: "call-9", ask: "To save money, you set max output tokens to 50, and now many answers stop in the middle. What do you do?", ok: 1, options: [
      o("Add “Finish your last sentence” to the system prompt", "The program stops at 50 tokens, whatever the instruction says. A long answer is still cut."),
      o("Raise the limit, and ask for short answers", "The limit is a stop, not a length that the model aims at. The instruction shortens the answers, and the limit leaves room."),
      o("Cut each answer at its last full stop, then show it", "The text then looks whole and lacks its end, as with the advice about patience."),
    ] },
];
