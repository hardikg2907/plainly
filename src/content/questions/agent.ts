import type { Question } from "../types";

export const question: Question = {
  id: "agent", topic: "Agent loops and limits", text: "Your agent calls the same tool again and again. How do you find out why, and how do you stop it?",
  followUp: { from: 2, more: [] },
  parts: [
    { name: "Find the place", text: "I open the trace of the run, and look for the first call that stands there twice. Then I read the result just before the repeat, as the model decided on it." },
    { name: "Repair the cause", text: "Often this result does not say what happened: it is empty, or only “Error”. Each result says done, not allowed and why, or no answer. The tries belong to my code." },
    { name: "Stop it in code", text: "A text is no limit. Before each call of the model, the harness looks at the steps, the tokens and the time. Before each tool, it looks for an equal call. My own good runs give me the numbers." },
    { name: "End it well", text: "At a limit, or when an action got no answer, my code writes to the customer, and not the model: what is done, what is not done, and what is not known. Then a person takes over, with the trace." },
  ],
  more: [
    { q: "When do you not need an agent?", a: "When I can write down the path before the message arrives. Then fixed code is cheaper, faster and easier to test." },
    { q: "Does a larger model or thinking solve it?", a: "I would not count on it. In one test with a small model, thinking made one kind of loop much more frequent. The limits stay, whatever the model is." },
    { q: "Can’t a check for equal calls end a good run?", a: "Yes, so I try it on good runs first. After an action, it forgets the calls that only read. For those, I can also wait for the third equal call." },
  ],
};
