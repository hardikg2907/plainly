import type { Question } from "../types";

export const question: Question = {
  id: "think", topic: "Reasoning models", text: "When do you use a model that thinks before it answers, and when not?",
  followUp: { from: 0, more: [] },
  parts: [
    { name: "What it does", text: "A reasoning model writes its steps before its answer. Later tokens read them, so the answer has more calculation behind it." },
    { name: "When I use it", text: "For work with several steps, where my test shows more right answers, such as a refund with several rules." },
    { name: "When not", text: "Where the answer stands in the text that I send, or where a short line of steps does as well. There thinking only adds tokens and time." },
    { name: "What I watch", text: "Thinking is output: I pay for it, it counts toward the limit, and a limit that is too low gives an empty answer. I set the effort for each kind of work and read the stop reason." },
  ],
  more: [
    { q: "Why can a reply be empty, although you paid for it?", a: "The thinking and the answer share the limit. When the thinking fills it, the reply ends before the answer. I leave more room or lower the effort." },
    { q: "Why would you ask the same question several times?", a: "When tries can differ, taking the most common answer can raise the share of right ones. It costs each try, and it does not help when the common answer is wrong." },
  ],
};
