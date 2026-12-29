import type { PlannedChapter } from "./types";

/** The chapters that are not written yet, as they stand in docs/SYLLABUS.md. Only the pages that show them load this file. */
export const PLANNED: Record<string, PlannedChapter> = {
  evals: {
    text: "Find out how your app fails, and build tests that you can trust. At the end, you label replies and measure which mistakes a judge model catches.",
    lessons: [
      { id: "testset", title: "Error analysis and test sets", line: "Find out how your app fails, and turn that into tests", question: "You have an AI feature and no tests. How do you build the first test set?" },
      { id: "checks", title: "Choosing a grader", line: "Test text that has no single right answer", question: "Your feature writes free text, so there is no single right answer. How do you test it?" },
      { id: "judge", title: "LLM as a judge", line: "Let one model grade another, and check the grades", question: "You use one model to grade the answers of another. Why should anyone trust that grade?" },
      { id: "release", title: "Evals in CI", line: "Decide if a change ships, before your users see it", question: "You change the prompt, and the score falls from 90% to 86%. Do you ship it?" },
      { id: "live", title: "Monitoring quality in production", line: "Notice when real answers get worse", question: "The feature is live. How do you notice that the answers get worse?" },
      { id: "abtest", title: "A/B tests", line: "Find out if a new version really helps your users", question: "Your new prompt wins on the test set. How do you find out if it helps real users?" },
    ],
  },
  agents: {
    text: "Let a model use tools, and set the limits before it acts. At the end, you build a support agent with limits.",
    lessons: [
      { id: "tools", title: "Tool calling", line: "How a model asks your code to do something", question: "How does a model use a tool, and who really runs it?" },
      { id: "agent", title: "Agent loops and limits", line: "Why an agent gets stuck, and how to stop it", question: "Your agent calls the same tool again and again. How do you find out why, and how do you stop it?" },
      { id: "workflow", title: "Workflows and multi-agent systems", line: "When fixed steps are better than an agent", question: "When is an agent the wrong solution?" },
      { id: "context", title: "Context management", line: "What to keep when a chat gets too long", question: "The chat gets longer than the model can read. What do you keep, and what do you drop?" },
      { id: "approve", title: "Human approval and guardrails", line: "Checks before an agent sends money or deletes data", question: "What do you put in place before an agent may send money or delete data?" },
      { id: "inject", title: "Prompt injection", line: "When a text tries to give your app orders", question: "A user uploads a document that says “ignore your rules”. What can go wrong, and how do you protect the app?" },
      { id: "mcp", title: "MCP", line: "One standard way to connect tools", question: "What is MCP, and when would you use it instead of your own tool code?" },
      { id: "agenttest", title: "Testing agents", line: "Test something that takes a different path each time", question: "How do you test an agent that takes a different path each time?" },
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
