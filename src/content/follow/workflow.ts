import type { Round } from "../types";

export const round: Round = [
  {
    ask: "When do you need several agents?", ok: 2,
    options: [
      { text: "When one agent makes mistakes, as several see more", why: "More agents also pass on mistakes. In one study, a team got half as much right at planning as one agent." },
      { text: "When I have several job titles, such as planner and tester", why: "One agent can plan and test. Each handover between such roles loses what the one before knew." },
      { text: "When parts can be done apart and one agent is too weak", why: "Say there is too much to read for one context. Then each subagent reads its part, and the lead keeps a small context." },
    ],
    strong: "I start with one agent. I split the job when its parts can be done apart, and there is too much to read for one context. It costs more: a guide from 2026 says 3 to 10 times the tokens. So my tests must show that it is worth it.",
  },
  {
    ask: "Two agents change the same file at the same time. What happens?", ok: 0,
    options: [
      { text: "Each change makes sense, and together they don’t fit", why: "Neither knows what the other one decided. This can happen even when no line is lost." },
      { text: "The second change wins, so I let the better agent go last", why: "Then the first work is lost, and the second one was made for a file that has changed." },
      { text: "Nothing bad, as version control joins both changes", why: "It joins lines of text. It does not see that two decisions contradict each other." },
    ],
    strong: "Each one decides without knowing what the other has decided. So I let many agents read, and only one changes something. The others bring facts or review the change. When two must write, they get files that do not depend on each other.",
  },
  {
    ask: "Do you use a framework for all this, and why?", ok: 1,
    options: [
      { text: "Yes, from the start, as nobody writes such loops by hand", why: "The loop is short. Without having written it, you can’t tell what the framework does when it goes wrong." },
      { text: "When I need saved state or a pause, and I read its messages", why: "These two are real work to build. And the messages show what the model really got." },
      { text: "No, as every framework hides the prompt from me", why: "Some do. LangGraph says that it does not. So look at the messages before you decide." },
    ],
    strong: "I write the first version in plain code, because it is short and I see each message. I take a framework when I need more, such as going on after a crash or waiting for a person. Then I still look at the messages that it sends.",
  },
];
