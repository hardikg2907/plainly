import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You compare each tool’s description with what a person allowed. Is an update of a server safe now?", ok: 2,
    options: [
      { text: "Yes, as each change of the server changes a description", why: "A change in the code can leave each description as it is. Then your check finds nothing." },
      { text: "Yes, when you also compare the schemas of all tools", why: "The schema says which values come in. It says nothing about what the code then does with them." },
      { text: "No, as code can change and text stay the same", why: "Your app gets the definitions, and never the code. Only reading the change shows what is new in it." },
    ],
    strong: "No. My check sees the text that the model reads, and not the code. So I keep a version that I have read, and I read each change before I update. I also give the server only the rights that it needs.",
  },
  {
    ask: "The server is a remote one, run by a vendor. What changes now?", ok: 0,
    options: [
      { text: "You can’t pin it, so you must trust the vendor", why: "The code runs at the vendor, and changes when they want. What you read last month says nothing about today." },
      { text: "Nothing, as you fix the version in your package file", why: "Your file fixes the client library. The code of a remote server is not in your project." },
      { text: "The risk goes away, as no code of theirs runs on your computer", why: "Their code can’t read your files. It still gets your calls, and its descriptions still go into your prompt." },
    ],
    strong: "I can’t pin it, so I ask whether I trust the vendor with the data of these calls. I check their tool definitions for changes, give the login only the rights that are needed, and keep actions behind my own approval.",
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
