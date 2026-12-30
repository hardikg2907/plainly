import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You want to run a local MCP server that somebody else wrote. How do you limit what it can reach?", ok: 2,
    options: [
      { text: "A rule in the system prompt that forbids it to read your files", why: "The server is a program, and reads no system prompt. A rule for the model does not stop its code." },
      { text: "A check of its descriptions each time before it starts", why: "Descriptions say what the tools are for. They do not limit what the program opens." },
      { text: "A container with its files only, and its own key", why: "The program can open only what the container holds, and the key allows only what its job needs." },
    ],
    strong: "I run it in a container that holds only the files that it needs. I give it a key of its own with few rights. That does not stop a bad line inside those rights, so I still choose the maker and read updates.",
  },
  {
    ask: "The server is a remote one, run by a vendor. What changes now?", ok: 0,
    options: [
      { text: "You can’t keep an old version, so you trust or leave", why: "The code runs at the vendor, and changes when they want. What you read last month says nothing about today." },
      { text: "Nothing, as you set the version in your package file", why: "Your file sets the version of the client library. The code of a remote server is not in your project." },
      { text: "The risk goes away, as no code of theirs runs on your computer", why: "Their code can’t read your files. It still gets your calls, and its descriptions still go into your prompt." },
    ],
    strong: "I can’t keep an old version of it, so I ask whether I trust the vendor with the data of these calls. I check their tool definitions for changes, give the login only the rights that are needed, and keep actions behind my own approval.",
  },
  {
    ask: "A server that you trust offers 40 tools, and your app needs two of them. What do you do?", ok: 1,
    options: [
      { text: "Send all 40, as the model picks the two that it needs", why: "Each definition costs tokens in every call, and each extra tool is one more that can be picked wrongly." },
      { text: "Send only those two, and pass on only their calls", why: "Your app decides what goes into the request and which calls it passes on." },
      { text: "Ask the vendor to delete the other tools from the server", why: "Other apps may need them. Your own app can choose what it sends to the model." },
    ],
    strong: "My app is the one that builds the request, so I send only the two definitions, and pass on only calls of these two. The login gets no more rights than they need. That saves tokens and keeps the choice small.",
  },
];
