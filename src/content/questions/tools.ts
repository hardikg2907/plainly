import type { Question } from "../types";

export const question: Question = {
  id: "tools", topic: "Tool calling", text: "How does a model use a tool in your app, and who really runs it?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "The round", text: "My request lists tools. The model writes a tool call, a name and values, and stops with `tool_use`. My code runs the function, and sends everything again with the result. Then the model answers." },
    { name: "Who runs it", text: "My code does. The model only writes text, so nothing has happened when a tool call arrives. Only the tools of the provider, such as a web search, run on its servers." },
    { name: "What I check", text: "The values are text from a model. I check the form, and then that the order belongs to the customer of the login: object-level authorization. When only the customer can know a value, I show it and wait for a yes." },
    { name: "What the model knows", text: "Of the tool itself, only the definition: name, description and schema. So I write what a tool does, and when to use it. I send few tools, as each call pays for all of them." },
  ],
  more: [
    { q: "What is the difference to structured output?", a: "Both give JSON in a set form. Structured output is the answer itself. A tool call asks my code to do something, and the model goes on with the result." },
    { q: "Can one reply hold two tool calls?", a: "Yes. Each result carries the id of its call, and all of them go back in one message. I run them at the same time only when they just read." },
    { q: "Does strict mode replace your checks?", a: "No. It keeps the form of the values. A number in the right form can still be invented, or belong to another customer." },
  ],
};
