import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "approve-1", ask: "An agent of a phone company gives customers a credit of up to 10 euros for a bad connection. One morning, a post on the internet says how easy this is. By noon, 9,000 customers have a credit, one each. Which limit was missing?", ok: 1, options: [
      o("One credit for each customer", "Each customer got only one. This limit held all morning, and the money still went out."),
      o("A limit for all credits of one day", "Each credit was small and allowed. Only a sum over all of them sees what happens."),
      o("Fewer steps for each run of the agent", "Each run was short. A limit on steps looks at one run, and not at 9,000."),
    ] },
    { id: "approve-2", ask: "An agent helps in a pharmacy. A customer asks for a double amount of a medicine. The agent writes: “Shall I order it?”, and the customer says yes. The order goes out. What was wrong?", ok: 0, options: [
      o("The yes came from the person who wanted the medicine", "The customer’s yes says what they want. If it is allowed, a rule or somebody from the pharmacy decides."),
      o("The question was too short, and did not name the amount", "With the amount, the same customer says yes again. It is still the wrong person."),
      o("The agent must not order anything at all", "A normal order inside the rules is fine. Only this one needed a no, or a person of the pharmacy."),
    ] },
    { id: "approve-3", ask: "A manager gets a request: 4,000 euros to a supplier. Before the manager answers, the agent finds a newer invoice, and asks for 4,600. Now the manager clicks yes on the old request. What happens?", ok: 2, options: [
      o("4,600 are paid, as the manager has approved this supplier", "The manager said yes to 4,000 euros, and has not seen the 4,600."),
      o("4,000 are paid, as the manager has said yes to them", "The newer invoice says that 4,000 is not right any more. So this request was closed."),
      o("Nothing is paid, and the request for 4,600 waits", "A yes holds for exactly what the request showed. Another amount is another decision."),
    ] },
    { id: "approve-4", ask: "An agent may pay up to 80 euros for one bill, and 200 for the day, without a person. Today, it paid 70, 60 and 50. Now a bill of 30 comes in. What happens?", ok: 2, options: [
      o("It is paid at once, as 30 is under 80", "This is only the first limit. For the day, 180 are used, and 30 more would be 210."),
      o("It is paid at once, as 180 is still under 200", "Look at the sum after the payment, and not before it: 210."),
      o("It waits for a person, although it is small", "70 + 60 + 50 = 180, and 30 more would go over the sum of the day."),
    ] },
    { id: "approve-5", ask: "A team lead says yes to every request of your agent within two seconds, about 200 times a day. What do you change first?", ok: 0, options: [
      o("Which requests need a yes at all", "Most of them can run inside limits. Then a few are left, and somebody can read them."),
      o("The colour of the button for dangerous requests", "It may help for a day. With 200 requests, nobody looks at the colour any more."),
      o("The team lead, for somebody who reads more slowly", "The next person gets 200 requests too, and will soon click just as fast."),
    ] },
    { id: "approve-6", ask: "Your agent sends invoices by email. After a restart, it finds one with the state `started`. What do you know about this email?", ok: 1, options: [
      o("It was not sent, or the state would be `sent`", "The program can have stopped after the email went out, and before it saved the new state."),
      o("Perhaps it was sent, so look it up first", "`started` is saved before the action. What came after it, only the email service knows."),
      o("It was sent, as `started` comes after the approval", "The approval only allows it. The program can have stopped before the email went out."),
    ] },
    { id: "approve-7", ask: "An agent can move meetings, order lunch for up to 60 euros, and sign contracts. Nobody has ever asked it to sign one. What do you do with this action?", ok: 1, options: [
      o("Leave it, and add “never sign by yourself” to the prompt", "This is a sentence, and a model can act against it. The tool is still there."),
      o("Take the tool away from the agent", "Nobody needs it, and one mistake is expensive. What does not exist can’t go wrong."),
      o("Leave it, and ask a person each time", "This is right for an action that somebody needs. Here, it only adds a way to a mistake."),
    ] },
    { id: "approve-8", ask: "An approval request holds a text by the agent: “Refund as discussed, all rules checked.” The person can open the order with one more click. What do you change?", ok: 0, options: [
      o("The facts of the order stand on the request", "Few people make the extra click. What must be seen stands on the request, and code reads it from the shop."),
      o("The agent names the rules that it checked", "This is still a text by the model. It can say “checked” when nothing was checked."),
      o("The person must confirm that they opened the order", "Then they click once more. It does not show them what they say yes to."),
    ] },
    { id: "approve-9", ask: "An agent writes programs, and runs them in a container with no network. A teammate wants to give it the folder with all customer files, “as nothing can get out”. What do you say?", ok: 2, options: [
      o("Yes, as without a network the files are safe", "The program can still change or delete them. And its result comes out, with whatever stands in it."),
      o("Yes, when the container also has a time limit", "A second is enough to delete a folder, or to write names into the result."),
      o("No, only the file that this job needs", "What is not in there can’t be deleted, and it can’t stand in the result."),
    ] },
];
