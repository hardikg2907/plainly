import type { Question } from "../types";

export const question: Question = {
  id: "workflow", topic: "Workflows and multi-agent systems", text: "When is an agent the wrong solution, and what do you build instead?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "Two questions", text: "When it decides something that I already know. So I ask two questions before I build: can I write down the rule, and can I write down the steps?" },
    { name: "The rule", text: "A rule with days, amounts or a status goes into code, in front of the action. The agent can stay. In a test with a small model, this check took 16 of 22 forbidden actions down to 0." },
    { name: "The steps", text: "Often plain code or one call of the model is enough. When a path comes again and again in the traces of an agent, I write it down as a workflow. The model reads the message, and code does the rest. It does only what I planned, so a router sends the rest to an agent. I compare both on the same test set." },
    { name: "When an agent is right", text: "When nobody can list the steps before, and I can see and repair its mistakes. I add subagents only when the parts can be done apart and there is much to read. Many may read, and only one changes something. Even then, a short text can pass on a stranger’s instruction, so my limits hold for the lead too." },
  ],
  more: [
    { q: "Does a workflow give more right answers than an agent?", a: "I can’t promise that. In one test with a small model, both were about equally good once the rule stood in code. The workflow read far fewer tokens, and lost each message with two wishes." },
    { q: "Do you take the rule out of the prompt, when it stands in code?", a: "No. The code decides, but the prompt still helps the model to ask for the right thing. When a limit changes, I change both." },
    { q: "Why not ask a second model if an action is allowed?", a: "For a rule with numbers, a comparison in code is right each time. A model can miss in both directions: it lets a forbidden action through, or it refuses an allowed one. A larger model may miss less, but I don’t need it here." },
    { q: "Where does a router go wrong?", a: "It can lose a second wish, or send an easy message to the agent for nothing. The lost wish is worse, as nobody notices it. So I test the router alone, with messages that I have sorted by hand, and I count both." },
  ],
};
