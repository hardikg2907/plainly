import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "tools-1", ask: "The model writes a call of `send_email`. Your server crashes before it reads this reply. Was the email sent?", ok: 1, options: [
      o("Yes, as the model had already written the call", "A tool call is only text. The model has no way to send an email."),
      o("No, as only your code sends it, and it never ran", "The call lay in a reply that nobody read. So nothing happened."),
      o("Yes, as the provider runs a call when your server does not", "The provider runs only its own tools, such as a web search. It does not have your function."),
    ] },
    { id: "tools-2", ask: "In an app for doctors, the model calls `get_file(patient)`. The doctor is logged in, and the patient is not. What does your code compare before it reads a file?", ok: 0, options: [
      o("The patient in the call with the list of patients of this doctor", "The doctor comes from the login, and your database knows whom this doctor treats."),
      o("The patient in the call with the form of a patient number", "A stranger’s number has the right form too. This says nothing about who may read the file."),
      o("The patient in the call with the name that the doctor typed", "The doctor could type any name. Reading a file needs a right, and not only a wish."),
    ] },
    { id: "tools-3", ask: "One reply asks for `change_address` and `get_order`, for the same order. Your code runs both at once. Sometimes the answer names the old address. What do you change?", ok: 2, options: [
      o("Give both calls the same id, so that the model sees that they belong together", "The id tells the results apart. With one id for both, the next request does not fit its calls."),
      o("Send back only the result of `change_address`, as the other one is old", "Each call needs its result. Without it, the next request fails."),
      o("Run them one after the other, as the first changes what the second reads", "`get_order` could read the row before the change was saved. In order, it reads the new address."),
    ] },
    { id: "tools-4", ask: "Your code runs a tool, and sends only the result to the model. The API answers with status 400. What is missing?", ok: 1, options: [
      o("A longer wait, as the model is still busy with the first call", "The first call is over. The API keeps nothing of it, so there is nothing to wait for."),
      o("The question and the tool call, which stand before the result", "The API keeps nothing. A result must follow its call, so send all messages again."),
      o("The flag `is_error`, which each result needs", "This flag is only for a result that failed. A normal one works without it."),
    ] },
    { id: "tools-5", ask: "A tool has a value `date`. The model writes dates in many forms, so you want to show it the right one. Which description do you write?", ok: 2, options: [
      o("“The day, such as 2027-06-15”", "When a customer names no day, the model can take this one. It is a real day."),
      o("“The day, such as 2027-06-15. Never send this very day”", "The date still stands there, and a model can break a rule. And one day, a customer may mean this very day."),
      o("“The day as YYYY-MM-DD. When there is none, ask for it”", "It shows the form, and holds no date that a model could take. Your code still checks the day."),
    ] },
    { id: "tools-6", ask: "You replace your own function for web search with the web search of your provider. Which part of your code can go?", ok: 0, options: [
      o("The part that runs a search and sends back its result", "The provider runs its own tool on its servers. So your code has nothing to run for it."),
      o("The owner check in `get_order`", "`get_order` still runs in your code, with values that a model wrote."),
      o("The part that sends the earlier messages again", "The API still keeps nothing from call to call, whoever runs the search."),
    ] },
    { id: "tools-7", ask: "A guest writes: “Book a table for Friday.” The model calls `book_table` with two people. The guest never said how many. What do you add?", ok: 1, options: [
      o("A check that a table for two is free on Friday", "It is worth having, and it passes here. It does not know how many people come."),
      o("A step that shows the booking, and waits for a yes", "Only the guest knows the number. So the guest has to see it before your code books."),
      o("Strict mode, so that the number of people is a whole number", "Two is a whole number. The form was right all the time."),
    ] },
    { id: "tools-8", ask: "A tool `reset_password(email)` answers “We sent a link” or “No account has this email”. The model tells the user which one it was. What do you change?", ok: 0, options: [
      o("One text for both: “If there is an account, a link is on its way”", "With two texts, a stranger can try emails and learn who has an account here."),
      o("The prompt: “Never tell the user that there is no account”", "The model still reads the difference, and an instruction does not surely keep it back."),
      o("The second text gets `is_error`, so that the user does not see it", "This flag tells the model that a call failed. It hides nothing from the user."),
    ] },
    { id: "tools-9", ask: "A tool gives back 30 orders with all their fields, 9,000 tokens. The model picks one, asks for two more tools, one after the other, and answers. What saves the most tokens?", ok: 1, options: [
      o("Send this result only once, as the API has it after that", "The API keeps nothing. Without the result, the next request fails."),
      o("Give back only the number, item and status of each order", "Three later calls read this result, so it counts as 27,000 tokens. Most fields are never used."),
      o("Cut the descriptions of these tools to one word each", "That saves a few hundred tokens, and the model then has to guess what a tool does."),
    ] },
];
