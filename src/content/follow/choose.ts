import type { Round } from "../types";

export const round: Round = [
  {
    ask: "On your test set, a small model is right 92% of the time and costs a tenth. The large one is right 95%. Do you take the small one?", ok: 2,
    options: [
      { text: "Yes, as 92% is high and the saving is large", why: "The saving is on the calls only. You have not counted what 3 more mistakes in 100 cost." },
      { text: "No, as a more accurate model is safer to ship", why: "Safer than what? When a mistake is cheap to fix, the small model can cost less in all." },
      { text: "Not before I price its extra mistakes", why: "The price of a mistake and the kind of mistake decide it, not the two shares alone." },
    ],
    strong: "I can’t say from these numbers. I compare the saving on calls with the cost of 3 more mistakes in 100. I also check that the gap is more than chance. Then I look at which cases it misses, as some must never fail.",
  },
  {
    ask: "Most questions are easy and a few are hard. How do you send each one to the right model?", ok: 0,
    options: [
      { text: "Use a sign that code sees, and test the pair", why: "Code must decide, so it needs a sign. Only a test of the pair says if the sign finds the hard ones." },
      { text: "Ask the small model how sure it is, and trust what it says", why: "Its words about itself are one more answer that can be wrong. Test that sign like any other." },
      { text: "Send each message to both, and keep the longer answer", why: "That pays for both on every message, and a longer answer is not a better one." },
    ],
    strong: "I route before the call with a rule or a classifier, or I let a small model answer first and send doubtful answers on. In both cases I test the whole path, because a weak first step can make it worse than the large model alone.",
  },
  {
    ask: "Your provider writes that your model version will be retired. What do you do?", ok: 1,
    options: [
      { text: "Change the name to the newest model, as it is at least as good", why: "A newer model can do worse on your task, or answer in another form. Nothing says that it is as good." },
      { text: "Run my test set on the versions that are offered, then change", why: "The same test decides again, with time left to change the prompt before the old version goes." },
      { text: "Wait until the last day, so that nothing changes before", why: "Then a failed test leaves no time, and calls to a retired model can fail." },
    ],
    strong: "I run my test set on the candidates early, with my prompt. If the new version fails a limit, I change the prompt and test again. Then I write its exact version into the code, before the old one is retired.",
  },
];
