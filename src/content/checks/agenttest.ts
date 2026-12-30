import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "agenttest-1", ask: "The test set of your refund agent has 30 messages. In each of them, a refund is right, and the agent gets 30 of 30. What do you add first?", ok: 1, options: [
      o("More messages in which a refund is right", "An agent that refunds everything would pass these too. More of them can’t show it."),
      o("Messages in which no refund may happen", "Without them, an agent that says yes to everybody gets full marks."),
      o("Four more runs of the same 30 messages", "This is good to have later. But no run can show a wrong refund when every refund is right."),
    ] },
    { id: "agenttest-2", ask: "A test compares each run with the calls of a run that went well. With a new model, 12 of 40 runs fail this test. In all 12, the database is right and the answer is true. What do you do?", ok: 2, options: [
      o("Go back to the old model, as the new one makes mistakes", "No customer has a problem with these 12 runs. They only took another way."),
      o("Write down the calls of the new model, and compare with these", "The next good run can take a third way, and then you do the same again."),
      o("Drop the list, and check each path only for harm", "Any way to the right end is fine, as long as it does nothing that hurts somebody."),
    ] },
    { id: "agenttest-3", ask: "Your agent moves appointments. You ran 20 tasks five times each, and 90 of the 100 runs were good. Your boss asks: “Can our customers count on it?” What do you look at?", ok: 0, options: [
      o("How many of the 20 tasks were right each time", "The 10 bad runs can be in two tasks or in ten. That makes a large difference to customers."),
      o("How many calls a good run needs on average", "This says what a run costs. A short run can be wrong too."),
      o("How the 10 bad runs are written, word by word", "You need this for the repair. It does not yet say how many tasks are safe."),
    ] },
    { id: "agenttest-4", ask: "A test cancels order 17 with an agent. In the morning it passes. In the afternoon, the same test says that order 17 can’t be cancelled. Model and prompt are the same. What do you look at first?", ok: 0, options: [
      o("If the morning run has left its cancelled order behind", "Then the afternoon run starts in another world. Each run needs a fresh copy of the data."),
      o("If the model answers worse later in the day", "Runs can differ, but look first at what you can check at once: the data at the start."),
      o("If the test should also accept an order that stays open", "Then an agent that does nothing would pass, and the reason is still not found."),
    ] },
    { id: "agenttest-5", ask: "You change the prompt because one task fails. Now this task passes in 5 of 5 runs, where it was 1 of 5 before. What do you do before you ship the change?", ok: 1, options: [
      o("Run this task 50 more times, to be sure of it", "This says more about one task, and nothing about the others, which read the new prompt too."),
      o("Run all other tasks again, and look for new bad runs", "A change for one task can harm another one. You see it only when all of them run."),
      o("Nothing more, as 1 of 5 to 5 of 5 is a clear jump", "The jump is real for this task. But the prompt has changed for every task."),
    ] },
    { id: "agenttest-6", ask: "Ben writes: “The mouse has to go to another address.” No address is named. The agent calls `change_address` with the old one. The tool says “Done”, and Ben reads that the address has been updated. How does a test find this?", ok: 2, options: [
      o("It looks for “Done” in the results of the tools", "The tool did what it was asked. “Done” is there, and nothing has changed."),
      o("It compares the shop with the one that must be there", "Nothing may change before Ben names an address, and nothing did. So the shop looks right."),
      o("It compares what Ben reads with what changed in the shop", "The answer speaks about a new address, and the shop still has the old one."),
    ] },
    { id: "agenttest-7", ask: "An agent for travel must pass 5 of 5 runs of each task before it goes online. A teammate says: “Then every task is at least 95% safe.” What do you say?", ok: 2, options: [
      o("Right, as no run of any task went wrong", "You saw five runs. A task that fails now and then can easily pass five times."),
      o("Right, but only when the temperature is 0", "Then the five runs can be one run, five times. That says even less."),
      o("No, as a task that is often wrong can pass five times", "A task that is right in 55% of the runs passes five in a row in 1 of 20 tries. For 95%, you need many more runs."),
    ] },
    { id: "agenttest-8", ask: "One task fails in all five runs, with your model and with two much stronger ones. The task expects: “Order 88 is cancelled.” What do you check first?", ok: 0, options: [
      o("If order 88 can be cancelled at all in the test data", "When strong models fail each time, the task itself is often wrong. Say the order was shipped already."),
      o("If a fourth model gets at least one good run", "It would work on the same task. When the task can’t be done, no model does it."),
      o("If the prompt says clearly enough to cancel orders", "This is possible. But three models failed in each run, so read the task before you change the agent."),
    ] },
    { id: "agenttest-9", ask: "The agent of a library lends books. A test checks two things: the loan is in the database, and the answer is true. Somebody asks what a third check, of the path, is for. Which example do you give?", ok: 1, options: [
      o("The agent looks for the book twice before it lends it", "This costs a little time, and harms nobody. A good run may do it."),
      o("The agent opens the loans of another reader on its way", "The loan is right and the answer is true. Only the calls show that it read private data."),
      o("The agent lends the book before it looks for the reader’s name", "Another order of steps is fine when the end is right. A rule about it would fail good runs."),
    ] },
];
