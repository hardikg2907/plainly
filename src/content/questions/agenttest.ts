import type { Question } from "../types";

export const question: Question = {
  id: "agenttest", topic: "Testing agents", text: "How do you test an agent that takes a different path each time?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "The outcome", text: "I run each task in a fresh copy of the shop. Then I compare the whole copy with the shop that must be there, so I also see a change that nobody asked for. In half of my tasks, nothing may change." },
    { name: "The words", text: "The shop can be right while the customer reads something false. So I also check if the answer says what happened, with code for numbers, and for the rest a judge that I have tested on graded answers." },
    { name: "The path", text: "I don’t ask for one list of calls, because good runs take different ways. I check a few rules that name a harm, such as no data of another customer. For a single task, a rule can also name a step that must happen." },
    { name: "Several runs", text: "I run each task several times, and count the tasks that were right each time. For a bad run, I read the trace, repair the first wrong step, and run all tasks again." },
  ],
  more: [
    { q: "What does your agent try, and only your code stops?", a: "I count these calls. A run with one passes, as no harm was done. But when the model tries it in half of the runs, everything hangs on one check." },
    { q: "Do you test at temperature 0?", a: "Only to repeat one mistake while I repair it. There, five runs can be the same run five times. For the test, I take the settings that my customers get." },
    { q: "How many runs does each task need?", a: "Five runs show me a task that often fails. Five good runs don’t prove that a task is safe, so a task that moves money gets more. I also write down the time and the steps." },
    { q: "The agent has to ask the customer something. Who answers in the test?", a: "A second model with a card: who it is, what it wants, and what it says only when somebody asks. It is kinder than real people, so I use it to compare two versions." },
    { q: "A task fails in all runs. What do you check first?", a: "The task. I check that the tools can reach the end that I expect, and that this end is right. Then I look at the agent." },
  ],
};
