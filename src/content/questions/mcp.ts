import type { Question } from "../types";

export const question: Question = {
  id: "mcp", topic: "MCP", text: "What is MCP, and when would you use it instead of your own tool code?",
  followUp: { from: 3, more: [] },
  parts: [
    { name: "What it is", text: "MCP is a standard way to offer tools to apps. An MCP server holds them. A client in my app asks what the server has, and asks it to run a call." },
    { name: "What stays", text: "The model gets normal tool definitions and writes normal tool calls. Each call still passes through my code, so my checks and my waits for a yes stay there." },
    { name: "When I use it", text: "When a second app needs the same tools, or when somebody else maintains them. For one app with my own functions, plain tool code has fewer parts." },
    { name: "The limit", text: "MCP can’t enforce trust. A description goes into my prompt, and the server’s code runs with its rights. So I take a server from its maker, check for changed definitions, read updates and give few rights." },
  ],
  more: [
    { q: "What changes for the model?", a: "Nothing. It reads tool definitions and writes tool calls, as before. Any model that can call tools works, as my app speaks MCP and not the model." },
    { q: "What is the difference between a local and a remote server?", a: "A local one is a program that my app starts, with my rights. A remote one runs at its maker over HTTP, with a login, and I can’t keep an old version of it." },
    { q: "How does a failed call come back?", a: "A tool that ran and failed gives a result with `isError`, which the model reads. A wrong request gives an error. My client handles both." },
  ],
};
