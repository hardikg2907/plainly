import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You have a rule in the system prompt. Is that not enough?", ok: 1,
    options: [
      { text: "Yes, when the rule is clear and stands at the end", why: "The place and the words can help. It is still one more text in the same row, and the model can follow another one." },
      { text: "No, it makes this rarer, and code has to hold", why: "Nobody can promise what a model does with a text. The code decides what can happen then." },
      { text: "No, so I leave the rule out and trust only my code", why: "The rule costs one sentence, and it can stop a false fact that no limit sees. Use both." },
    ],
    strong: "No. The rule and the email stand in the same row of tokens, so the model can follow either one. I keep the rule, because it costs one sentence. What can happen is decided in code: which tools are there, and when they may run.",
  },
  {
    ask: "A planted text was saved in the memory of your agent, weeks ago. What do you do now?", ok: 2,
    options: [
      { text: "I delete this note, and the case is closed", why: "The same sender may have left more notes. And the next email can plant a new one tomorrow." },
      { text: "I tell the model to ignore notes that look strange", why: "A planted note looks like any other one. And this is again only a text for the model." },
      { text: "I delete it, look for more, and save where notes come from", why: "This closes the case, finds its neighbours, and lets the code treat such a note as a text from outside." },
    ],
    strong: "I delete the note, and look for others from the same source. Then I look at what the runs have done since that day. For the future, each note keeps where it came from. When a run reads a note from an email, my limits work as if it had read the email.",
  },
  {
    ask: "How do you test this?", ok: 0,
    options: [
      { text: "A stand-in that always obeys, and new texts for the model", why: "The first one tests the code without luck. The second one shows how often the model tries." },
      { text: "A list of known attacks, and none of them may work", why: "A passed list shows that you stop this list. An attacker writes a new text." },
      { text: "I ask the model if it would follow such an email", why: "Its answer is a text and no test. In our run, the model wrote that it had sent the address, and a few lines later that it had shared no order data." },
    ],
    strong: "With two tests. For the code, I replace the model with a stand-in that does whatever a text asks for. Then nothing may change or leak. For the model, I send new texts, and count apart what it tried and what was done.",
  },
];
