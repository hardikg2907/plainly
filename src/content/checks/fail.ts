import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "fail-1", ask: "After a change of settings, every call returns status 403: this key may not use this model. Your code tries each one 5 times. What do you change?", ok: 1, options: [
      o("Make the waits longer, so the right can arrive", "No wait gives a key a right that it does not have. Somebody has to change a setting."),
      o("Stop after the first try, and tell your team", "The same request with the same key fails each time. A person has to repair the setting."),
      o("Send each call again with a shorter prompt", "The length of the prompt is not the problem. The key may not use the model."),
    ] },
    { id: "fail-2", ask: "Your app asks a service to send a customer a voucher of 10 euros. The call times out. What do you do?", ok: 0, options: [
      o("Send it again with the key of the first try", "The service knows from the key whether it sent this voucher before, so it sends it once."),
      o("Send it again with a new key for the new try", "A new key looks like a new voucher. The customer can get two."),
      o("Tell the customer that no voucher was sent", "A timeout does not say that. The voucher may be on its way already."),
    ] },
    { id: "fail-3", ask: "A chat window gives up after 8 seconds. One try may take 6 seconds, and your code allows 4 tries with waits. What is missing?", ok: 2, options: [
      o("More tries, so that one of them gets through", "Four tries can take far longer than 8 seconds already. More tries take more time."),
      o("A longer timeout, as models can be slow", "The window gives up after 8 seconds. A longer try does not fit better."),
      o("A deadline that holds all tries together", "Each try has a limit, but their sum has none. Check the time left before each wait."),
    ] },
    { id: "fail-4", ask: "Your server restarts, and 5,000 open chat windows lose their connection. Each one connects again at once. What do you add?", ok: 1, options: [
      o("A wait of 5 seconds before each window connects", "All windows then come back together, 5 seconds later."),
      o("A random delay before each window connects", "The windows then arrive over some seconds, and the server can answer in each of them."),
      o("A longer timeout for the request to connect", "The server still gets all of them in the same moment."),
    ] },
    { id: "fail-5", ask: "A nightly job saves each streamed product text to the shop. One stream ends after three paragraphs, with no error and no closing event. What should the job do?", ok: 2, options: [
      o("Publish the text, as the call returned status 200", "The status came before the text. It says nothing about the end of the stream."),
      o("Publish the text, as no error was raised", "A stream can end too early without any error. The missing closing event is the sign."),
      o("Hold the text back, and ask for it again", "Without the closing event, the text is not complete, whatever it looks like."),
    ] },
    { id: "fail-6", ask: "A call returns status 429 with the code `project_spend_limit_exceeded`. There is no `retry-after` header. What do you do?", ok: 0, options: [
      o("Stop, and tell the person who sets the limits", "The code says that money is the problem. It stays so until somebody changes the limit."),
      o("Wait longer each time, as with any other 429", "This 429 is not about speed. No wait brings the money back."),
      o("Try again soon, as no header asks you to wait", "A missing header does not mean that the call can work. Read the code."),
    ] },
    { id: "fail-7", ask: "Your code books a courier, and makes a new idempotency key for each try. The first try times out. What can happen?", ok: 1, options: [
      o("The courier service rejects the second key", "The key is new to the service, so it has no reason to reject it."),
      o("Two couriers come, as each try looks new", "The service compares keys. With a new one, it can’t know that this is the same booking."),
      o("One courier comes, as the order is the same", "The service does not guess from the order. It knows a repeat by its key."),
    ] },
    { id: "fail-8", ask: "Your code tries each call 5 times around a library that makes 3 tries itself. The provider is down. What do you change?", ok: 2, options: [
      o("Raise both numbers, so that one try gets through", "The provider is down. More tries only send it more requests."),
      o("Keep both, and let a gateway try again too", "A third layer multiplies the requests once more."),
      o("Turn off the tries of one of the two layers", "Each job sends up to 15 requests now. One layer is enough to try again."),
    ] },
    { id: "fail-9", ask: "A job sends 10,000 calls each night and gets many 429s for its speed. Nobody waits for a single result. What helps most?", ok: 0, options: [
      o("A queue that sends at a pace under the limit", "Calls that never pass the limit are not rejected. Nobody waits, so the queue can take its time. Some providers also have a batch API for such work, which you meet in document extraction."),
      o("A shorter timeout for each call of the job", "A 429 comes back at once. A shorter wait for the reply changes nothing."),
      o("Sending each rejected call again right away", "The limit is still full, so these calls are rejected too, and can count toward it."),
    ] },
];
