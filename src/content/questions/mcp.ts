import type { Question } from "../types";

export const question: Question = {
  id: "mcp", topic: "MCP", text: "What is MCP, and when would you use it instead of your own tool code?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "What it is", text: "MCP is a standard way to offer tools to apps. An MCP server holds them. A client in my app asks what the server has, and asks it to run a call." },
    { name: "What stays", text: "The model gets normal tool definitions and writes normal tool calls. With my own client, each call still passes through my code, so my checks and my waits for a yes stay there. Other apps may call my server too. So what must always hold stands in my server." },
    { name: "When I use it", text: "When an app that I did not write needs my tools, or when somebody else maintains the tools that I want. For my own apps, plain code or a shared package can be enough." },
    { name: "The limit", text: "MCP can’t enforce trust. A description and each result go into my prompt, and the server’s code runs with its rights. So I take a server from its maker, check for changed definitions, read updates and give few rights." },
  ],
  more: [
    { q: "What changes for the model?", a: "Nothing. It reads tool definitions and writes tool calls, as before. Any model that can call tools works, as my app speaks MCP and not the model." },
    { q: "Why not a shared library?", a: "For my own apps, that is often enough. But I can’t put my library into an app that somebody else made. Such an app can still talk to my server, if both use MCP." },
    { q: "Where does your server run when three apps use it?", a: "Once, as a remote server over HTTP. Each request comes with a login, and the server takes the user from it. With stdio, each app would start its own copy." },
    { q: "How does a failed call come back?", a: "A tool that ran and failed, also on a wrong value, gives a result with `isError`, which the model reads. A request in the wrong form gives an error. My client handles both." },
  ],
};
