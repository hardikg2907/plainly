import type { PlannedChapter } from "./types";

/** The chapters that are not written yet, as they stand in docs/SYLLABUS.md. Only the pages that show them load this file. */
export const PLANNED: Record<string, PlannedChapter> = {
  agents: {
    text: "Let a model use tools, and set the limits before it acts. At the end, you build a support agent with limits.",
    lessons: [
      { id: "tools", title: "Tool calling", line: "How a model asks your code to do something", question: "How does a model use a tool in your app, and who really runs it?" },
      { id: "agent", title: "Agent loops and limits", line: "Why an agent gets stuck, and how to stop it", question: "Your agent calls the same tool again and again. How do you find out why, and how do you stop it?" },
      { id: "agentic", title: "Agentic search", line: "Let the model search again with what it found", question: "Your RAG app searches once and answers. When do you let the model search several times instead?" },
      { id: "context", title: "Context engineering", line: "Choose what the model reads at each step", question: "Your agent is at step 30, and its context is full of old tool results. What do you keep, and what do you drop?" },
      { id: "workflow", title: "Workflows and multi-agent systems", line: "When to write the steps down yourself", question: "When is an agent the wrong solution, and what do you build instead?" },
      { id: "inject", title: "Prompt injection", line: "When a text gives your agent orders", question: "Your agent reads support emails, and it can send email. An email asks it to forward the customer list. What protects you?" },
      { id: "approve", title: "Human approval and limits", line: "Limits before an agent sends money or deletes data", question: "What do you put in place before an agent may send money or delete data?" },
      { id: "mcp", title: "MCP", line: "One standard way to connect tools", question: "What is MCP, and when would you use it instead of your own tool code?" },
      { id: "agenttest", title: "Testing agents", line: "Look into the shop first, then ask if the customer reads the truth", question: "How do you test an agent that takes a different path each time?" },
    ],
  },
  run: {
    text: "Follow one request through the app, and find out what it costs and why it is slow. At the end, you read the record of a real request and cut its cost.",
    lessons: [
      { id: "trace", title: "Tracing and observability", line: "Follow one request through every step", question: "A user says that the assistant gave a wrong answer yesterday. How do you find out what happened?" },
      { id: "cost", title: "Cost and prompt caching", line: "Find out what you pay for, and pay less", question: "Your AI feature costs three times the plan. Where do you look first?" },
      { id: "speed", title: "Latency and streaming", line: "Make users wait less", question: "Users wait ten seconds for an answer. How do you make it faster?" },
      { id: "private", title: "Data privacy", line: "Keep personal data away from an outside model", question: "How do you keep personal data away from an outside model?" },
      { id: "ship", title: "Deploying AI apps", line: "Put your app online, and go back when it breaks", question: "How do you bring a change of a prompt or a model to your users without a surprise?" },
      { id: "serve", title: "Serving open models", line: "Run your own model, and know what it costs", question: "When do you run your own model and not call an API?" },
    ],
  },
  interview: {
    text: "Put everything together. You design a whole system with numbers for load, cost and quality, build it, and explain what you would change.",
    lessons: [
      { id: "design", title: "AI system design", line: "Draw a whole system in 45 minutes", question: "Design a support assistant for a shop with a million customers. You have 45 minutes." },
      { id: "defend", title: "Presenting your project", line: "Explain what you built, and why", question: "Walk me through an AI system that you built. What would you change today?" },
    ],
  },
};
