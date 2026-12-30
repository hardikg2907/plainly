import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "agent-1", ask: "Each evening, a shop saves all new invoices as PDF files, and sends them to its tax adviser. A teammate wants an agent for it. What do you say?", ok: 1, options: [
      o("Yes, as the number of invoices is different each evening", "A loop over the invoices handles any number. What happens to each one is always the same."),
      o("No, as the path is the same each evening, so code is enough", "You can write the path down before. Code does it cheaper, and leaves no invoice out."),
      o("Yes, but with a step limit, so that it can’t send too many", "The limit ends a run, but there is nothing here for a model to decide."),
    ] },
    { id: "agent-2", ask: "The tool `pay_invoice` waits for the bank, and no answer comes in time. It gives back “Error”. The agent tells the user that the payment failed. The user pays again by hand, and the bank books both. What should the tool give back?", ok: 2, options: [
      o("“Error: timeout. Please try again.”", "Now the model may send the payment again, and that is the same double payment."),
      o("An empty text, so that the model says nothing wrong", "After an empty text, a model can say that the payment is done. It has nothing to go by."),
      o("“No answer. We do not know if it was paid.”", "This is all that anybody knows. So the user can look at the account first."),
    ] },
    { id: "agent-3", ask: "Your agent reads web pages. No run has more than 6 steps, but some cost twenty times as much as others, as some pages are very long. Which limit do you add?", ok: 1, options: [
      o("A lower step limit, such as 4", "It cuts off good runs with short pages, and one long page still costs as much."),
      o("A budget in tokens for each run", "The cost comes from the length of the pages, so count what the steps read."),
      o("A check for equal calls", "These runs do not repeat anything. They read long pages, and each page only once."),
    ] },
    { id: "agent-4", ask: "You choose a step limit from 300 traces. The runs with a right answer took up to 8 steps. The wrong ones took up to 40. Which limit do you try first?", ok: 0, options: [
      o("About 10, a little more than the longest right run", "It cuts none of the right runs that you know, and it ends the long wrong ones."),
      o("40, so that no run in your traces is cut off", "The runs with more than 8 steps never ended right. You only pay longer for them."),
      o("4, half of what the longest right run needs", "Then right runs with 5 to 8 steps are cut off, and these users get no answer."),
    ] },
    { id: "agent-5", ask: "An agent searches for a blue bag that the shop does not have. It tries “blue bag”, “bag in blue”, “navy bag”, and so on. Your check for equal calls is on. What ends this run?", ok: 2, options: [
      o("The check, as all these searches mean the same", "The check compares the values as they stand there. Each of these texts is a new one."),
      o("Nothing, as each search is allowed", "This is true for each search alone. But the harness also counts the steps."),
      o("The step limit, as each search counts as a step", "No call comes twice, so only a limit that counts can end this run."),
    ] },
    { id: "agent-6", ask: "An agent has sent a refund, and then it searches for a help page until it reaches the step limit. What does the customer read?", ok: 1, options: [
      o("“Something went wrong. Please try again later.”", "The refund is done. A customer who tries again may ask for it a second time."),
      o("“Done: the refund. A colleague takes over now.”", "Your code knows this from the trace. The search only reads, so it left nothing open."),
      o("“Not known: the refund. A colleague takes over now.”", "The tool said that the refund is done. “Not known” is only for an action without an answer."),
    ] },
    { id: "agent-7", ask: "In step 3 of a run, the stop reason is `refusal`. Your loop goes on only while the stop reason is `tool_use`, and then it shows the text of the last reply. What is wrong?", ok: 0, options: [
      o("It shows a text that is no answer as if it were one", "The loop ends, but the run is not finished. Only the text after `end_turn` is an answer."),
      o("The loop never ends, as `end_turn` does not come", "It ends on each stop reason that is not `tool_use`, so it ends here too."),
      o("It must run the tools of step 3 before it ends", "The model declined, so there is no complete reply. No tool should run after it."),
    ] },
    { id: "agent-8", ask: "A trace shows: `find_flight` → 3 flights. `book_flight` → “Not allowed: the passport number is missing.” Then `find_flight` again, five times, with the same values. What do you look into first?", ok: 2, options: [
      o("The result of `find_flight`, as it is called so often", "It gave 3 flights each time, so it works. The model had them already in the first step."),
      o("The step limit, as it let five equal calls through", "A lower limit ends the run earlier. It does not tell you why the model got stuck."),
      o("The result of `book_flight`, just before the repeat", "The model did not ask the user for the number. So look at this text, and what the prompt says about it."),
    ] },
    { id: "agent-9", ask: "The first step of a run reads 2,000 tokens, and each later step reads 1,000 more than the one before. How many input tokens do 4 steps read together?", ok: 1, options: [
      o("5,000 tokens", "That is what the fourth step reads alone. The three steps before it count too."),
      o("14,000 tokens", "2,000 + 3,000 + 4,000 + 5,000. Each step reads everything before it again."),
      o("8,000 tokens", "That is 4 times the first step. The later steps read more, as the calls and results are added."),
    ] },
];
