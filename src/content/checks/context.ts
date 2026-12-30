import { o } from "../case-option";
import type { Check } from "../types";

export const cases: Check[] = [
    { id: "context-1", ask: "An agent for code has opened 30 files, and changed two of them. Its context is nearly full. What does your code take out first?", ok: 1, options: [
      o("The two calls that changed a file", "They are what the agent did. When a call is long, keep the tool, the file and how it ended, and shorten the rest."),
      o("The text of files that it read long ago", "This is most of the context, and the agent can open each file again."),
      o("The task, as the agent has begun with it already", "The model keeps nothing between two steps. Without the task, it does not know what to do."),
    ] },
    { id: "context-2", ask: "A user of a hotel’s agent wrote: “A quiet room, and never on the ground floor.” After a summary, the agent books a room on the ground floor. The summary says “quiet room, ground floor”. What do you repair?", ok: 2, options: [
      o("The tool, so that it books no ground floor", "Other guests want one. The tool can’t know what this guest wrote."),
      o("The limit of the summary, so that it can be longer", "The summary had room for “ground floor”. It turned the wish around."),
      o("Your code copies the guest’s sentence next to the summary", "Then the model reads the wish as it was written, and no summary can change it."),
    ] },
    { id: "context-3", ask: "An agent sends reminders for unpaid invoices. You switch on a ready function that clears old tool results, and leave its settings as they are. What do you check?", ok: 0, options: [
      o("If it also clears the results of `send_reminder`", "Ready functions often clear the results of all tools. You have to name the ones that act."),
      o("If it also clears the system prompt with your rules", "Such a function changes only results of tools. The system prompt stays."),
      o("If the model agrees with what is cleared", "The model is not asked. It reads what is there in the next step."),
    ] },
    { id: "context-4", ask: "Your summaries were tested on chats that got one summary, and all was well. In production, some chats get five in a row, and users complain. What do you test now?", ok: 2, options: [
      o("More chats with one summary, to be sure of the number", "You know this case already. The complaints come from chats with five."),
      o("One summary with a larger model", "It may write better ones. But you still don’t know what the fifth one has left."),
      o("What is still right after the fifth summary", "Each one is made from the one before, so losses add up. A test with one can’t show it."),
    ] },
    { id: "context-5", ask: "A context window has 10,000 tokens. Rules, tools and the place for the answer take 4,000. Each call with its result takes 900. How many calls with their results fit?", ok: 0, options: [
      o("6", "10,000 − 4,000 = 6,000, and 6,000 ÷ 900 = 6.67. The seventh does not fit any more."),
      o("7", "7 × 900 = 6,300, and only 6,000 tokens are free. The last one would go over the end."),
      o("11", "10,000 ÷ 900 = 11.1. But the rules, the tools and the answer need their place too."),
    ] },
    { id: "context-6", ask: "An agent wrote a letter to “The address given above”. The run had no error. Where do you look first?", ok: 1, options: [
      o("In the tool that sends letters, as it took a wrong address", "It can refuse such a text, and that is a good check. But it does not tell you why the model wrote it."),
      o("In the context of this step, to see if the address stood there", "The model writes from what it reads. When the address is missing, the cause is in how the context was made."),
      o("In the settings of the model, as the temperature may be too high", "A lower temperature does not bring back an address that the model did not read."),
    ] },
    { id: "context-7", ask: "Your code gives the model a list: “Done already: 1 parcel label for order 88.” Labels cost money. In a test, no label is made twice in 50 runs. What do you do before you go online?", ok: 1, options: [
      o("Nothing more, as 50 runs without a mistake are enough", "The list informs the model. With thousands of runs, one of them can still go against it."),
      o("The tool looks if order 88 has a label, before it makes one", "This check holds each time, also when the model overlooks the list."),
      o("The list gets the words “Never do this again”", "This is one more text in the context. The model can go against it as well."),
    ] },
    { id: "context-8", ask: "A model comes out with a context window five times as large. Your agent’s longest chats now fit without a summary. What do you do?", ok: 2, options: [
      o("I take out all code for summaries at once", "Longer chats will come. And before you have tested it, you don’t know how well the model reads such a long context."),
      o("I change nothing, as a long context is always worse", "In some tests it is worse. For your chats, only a test can tell you."),
      o("I send everything, and compare answers and cost", "Without a summary, nothing gets lost on the way. But each step reads more, so look at both."),
    ] },
    { id: "context-9", ask: "An agent has 80 tools. Their definitions take a third of the context window in each step, and most runs use two of them. What helps most?", ok: 0, options: [
      o("One tool that searches the others, and loads what is needed", "Then two definitions come in, and not eighty. The price is one step more."),
      o("Clear the results of the tools more often", "The definitions take the room here, and clearing results does not touch them."),
      o("A summary of the definitions, written by the model", "The model needs the exact names of the tools and their values. A summary can lose them."),
    ] },
];
