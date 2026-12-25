import type { PlannedChapter } from "./types";

/** The chapters that are not written yet, as they stand in docs/SYLLABUS.md. Only the pages that show them load this file. */
export const PLANNED: Record<string, PlannedChapter> = {
  basics: {
    text: "Write prompts that hold up, get JSON that you can trust, and handle a call that fails. At the end, you repair a broken function that calls a model.",
    lessons: [
      { id: "prompts", title: "Prompts that hold up", question: "How do you write a prompt that still works for 1,000 different inputs?" },
      { id: "json", title: "JSON you can trust", question: "Your model must return JSON, but sometimes it breaks your app. What do you do?" },
      { id: "fail", title: "When the call fails", question: "The model API times out in the middle of a request. What does your app do?" },
      { id: "choose", title: "Which model, or fine-tune?", question: "How do you choose a model, and when would you fine-tune one?" },
    ],
  },
  evals: {
    text: "Build a test set from real failures, and find out which scores you can trust. At the end, you label 50 answers and measure how often a model that grades disagrees with you.",
    lessons: [
      { id: "testset", title: "From failures to a test set", question: "You have an AI feature and no tests. How do you build the first test set?" },
      { id: "judge", title: "Can you trust the judge?", question: "You use one model to grade the answers of another. Why should anyone trust that grade?" },
      { id: "release", title: "Before each release", question: "You change the prompt, and the score falls from 90% to 86%. Do you ship it?" },
      { id: "live", title: "Is it still good with real users?", question: "The feature is live. How do you notice that the answers get worse?" },
    ],
  },
  agents: {
    text: "Let a model use tools, and set the limits before it acts. At the end, you build a support agent with limits.",
    lessons: [
      { id: "tools", title: "Tools and the loop", question: "How does a model use a tool, and who really runs it?" },
      { id: "agent", title: "Stuck in a loop", question: "Your agent calls the same tool again and again. How do you find out why, and how do you stop it?" },
      { id: "workflow", title: "Workflow, one agent or several?", question: "When is an agent the wrong solution?" },
      { id: "context", title: "Long chats", question: "The chat gets longer than the model can read. What do you keep, and what do you drop?" },
      { id: "approve", title: "Before it acts", question: "What do you put in place before an agent may send money or delete data?" },
      { id: "inject", title: "Tricked prompts", question: "A user uploads a document that says “ignore your rules”. What can go wrong, and how do you protect the app?" },
      { id: "mcp", title: "Shared tools (MCP)", question: "What is MCP, and when would you use it instead of your own tool code?" },
      { id: "agenttest", title: "Test an agent", question: "How do you test an agent that takes a different path each time?" },
    ],
  },
  run: {
    text: "Follow one request through the app, and find out what it costs and why it is slow. At the end, you read the record of a real request and cut its cost.",
    lessons: [
      { id: "trace", title: "Follow a request", question: "A user says that the assistant gave a wrong answer yesterday. How do you find out what happened?" },
      { id: "cost", title: "What it costs", question: "Your AI feature costs three times the plan. Where do you look first?" },
      { id: "speed", title: "Speed and streaming", question: "Users wait ten seconds for an answer. How do you make it faster?" },
      { id: "private", title: "Private data", question: "How do you keep personal data away from an outside model?" },
    ],
  },
  interview: {
    text: "Put everything together, and talk about it. At the end, you design a system in 45 minutes and build one with AI in two hours.",
    lessons: [
      { id: "design", title: "Design a whole system", question: "Design a support assistant for a shop with a million customers. You have 45 minutes." },
      { id: "defend", title: "Defend your project", question: "Walk me through an AI system that you built. What would you change today?" },
    ],
  },
};
