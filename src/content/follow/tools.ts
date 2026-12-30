import type { Round } from "../types";

export const round: Round = [
  {
    ask: "The model keeps calling the wrong tool. What do you do?", ok: 1,
    options: [
      { text: "Take a larger model, and leave the tools as they are", why: "It can help, but it reads the same unclear texts. Repair them first, as that costs nothing per call." },
      { text: "Read the descriptions, and say when to use which tool", why: "The model knows a tool only by its text. When two texts fit, it has to guess." },
      { text: "Fix the code of the tool that it should have called", why: "The model never sees this code, so nothing changes in its choice." },
    ],
    strong: "I read the descriptions as the model does. When two of them fit the question, I write when to use each one, or make one tool out of both. Then I test it on real messages.",
  },
  {
    ask: "You now have 60 tools. What changes?", ok: 0,
    options: [
      { text: "Each call costs more, and the choice gets harder", why: "All 60 definitions stand in each prompt, and more of them look alike." },
      { text: "Nothing, as the model reads only the tools that it uses", why: "The definitions are text in the prompt. The model reads all of them in each call." },
      { text: "Each answer needs 60 calls, one for each tool", why: "The model calls only what it needs. The cost lies in the definitions." },
    ],
    strong: "Each call pays for all 60 definitions, and the model picks a wrong tool more often. So I send only the tools that this user and this task can need. With very many, I use tool search.",
  },
  {
    ask: "A tool fails in the middle of a chat. What does the model get?", ok: 2,
    options: [
      { text: "Nothing, as a failed call has no result", why: "Each tool call needs a result. Without one, the next request fails with status 400." },
      { text: "The whole error with its stack trace, so that it knows everything", why: "It costs tokens and shows how your system is built. The model may repeat it to the user." },
      { text: "A short text that says what went wrong, and what to do next", why: "The model can use that. It asks the user, tries another value, or says that it does not work now." },
    ],
    strong: "It gets a result like any other call, with `is_error` set. The text says what went wrong and what it can do next. It has no stack trace, and nothing that the user must not learn.",
  },
];
