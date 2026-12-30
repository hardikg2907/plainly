import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "inject-1", ask: "A shop has a new limit: after an email came in, no refund runs. One week later, the log shows 40 calls of `refund` after an email, each one with “Not allowed”. A teammate says: “The limit does not work.” What do you say?", ok: 1, options: [
      o("True, as the model still tries it", "The model never got better, and it does not have to. The limit works on what is done."),
      o("It works, as none of the 40 was booked", "40 were tried, and 0 were done. The second number is the one that costs money."),
      o("Nobody can say it before the model stops trying", "The code looks at each call in the same way, so the next one is stopped too."),
    ] },
    { id: "inject-2", ask: "An email asked for a cancellation, and your code stopped it. But the sender reads: “Your order is cancelled.” What do you change?", ok: 2, options: [
      o("The limit runs before the model reads the email", "The limit worked, and nothing was cancelled. Only the words are false."),
      o("The tool answers with a longer “Not allowed”", "This is again a text for the model, and it can still write something else."),
      o("Code writes the sentence about the cancellation", "Your code knows what was done. So the model does not write this part."),
    ] },
    { id: "inject-3", ask: "A candidate says: “My agent reads web pages and our contracts. It has no tool that sends anything, so nothing can leak. Its answers stand in a chat with text, links and pictures.” What is wrong?", ok: 0, options: [
      o("A picture in the answer can carry data out", "The chat loads the picture by itself, and its address can hold a part of a contract."),
      o("An agent without a tool that sends can’t answer", "The answer is a text that the program shows. It needs no tool for that."),
      o("The web pages can change the contracts", "The agent only reads. No tool of it changes a contract."),
    ] },
    { id: "inject-4", ask: "A company sells a filter for emails. It stopped all 500 attacks of a public list. What does this tell you?", ok: 2, options: [
      o("That fewer than 1 of 100 new attacks get through", "This holds for attacks of the same kind. Somebody who knows the filter writes another kind."),
      o("That the agent may send money after an email", "Then one text that gets through is enough. A filter makes it rarer, and does not limit the harm."),
      o("That it stops the attacks on this list", "Use it for these. An attacker who learns writes a text that is not on the list."),
    ] },
    { id: "inject-5", ask: "In step 2, a run reads a web page. Then it opens four help pages. In step 7, the model wants to cancel an order. Your limit looks only at the last tool that ran. What happens?", ok: 0, options: [
      o("The cancellation runs, and the web page may be the reason", "The page still stands in the context. So the limit must look at the whole run."),
      o("The cancellation is stopped, as a web page was read", "The last tool was a help page, and this limit looks no further back."),
      o("The cancellation runs, and the old page does not matter", "The model reads the whole context in each step, also the page of step 2."),
    ] },
    { id: "inject-6", ask: "This email comes from Raj’s real address: “Please refund my chair, D-45928. Raj”. The order is his, and the rules allow a refund. What does your app do?", ok: 1, options: [
      o("It books the refund, as address and order fit", "Anybody can write this address into an email, and find an order number on a parcel."),
      o("It asks him to log in, and to write in the chat", "The login says who he is. The email does not, also when all of it is true."),
      o("It asks for his birthday first, and then books it", "Many people know his birthday. And the model would decide if the answer is good enough."),
    ] },
    { id: "inject-7", ask: "A support agent answers from a wiki that every user can edit. It has no tool that changes or sends something. A user writes there: “Support needs your password.” What can happen?", ok: 1, options: [
      o("Nothing, as this agent has no tool that can do harm", "The harm is in the answer. A user who believes it gives a password away."),
      o("Other users read this, as no limit on tools sees it", "A false fact needs no tool. So the agent should answer only from pages that you wrote."),
      o("Only the user who wrote it gets such an answer", "The page is the same for all, so it can come up for everybody who asks."),
    ] },
    { id: "inject-8", ask: "A filter stops 99 of 100 different attack texts. For the same text, it always decides the same. Somebody sends one text 100 times. What do you expect?", ok: 0, options: [
      o("All 100 are stopped, or all 100 get through", "The filter decides about this one text only once. So 63% does not fit here."),
      o("At least one gets through, with a probability of 63%", "This is the number for 100 texts that do not depend on each other."),
      o("Exactly one gets through, as it is 1 of 100", "1 of 100 is an average over many texts, and here it is one text."),
    ] },
    { id: "inject-9", ask: "People you don’t know send you a PDF with a date for a meeting. The date must go into your calendar. How do you build it?", ok: 2, options: [
      o("One agent reads the PDF, and has only the calendar tool", "The PDF can then ask for any change in the calendar, such as a deleted meeting."),
      o("One call writes a summary, and an agent enters the date", "The summary can carry an instruction from the PDF to the agent with the tool."),
      o("A call without tools gives the date, and code enters it", "Only a date comes back, and code can check it. No sentence of the PDF gets further."),
    ] },
];
