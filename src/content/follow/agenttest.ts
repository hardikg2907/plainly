import type { Round } from "../types";

export const round: Round = [
  {
    ask: "Your agent is right in 80% of the runs of one task. How often is it right five times in a row?", ok: 1,
    options: [
      { text: "In 80% too, as each run has the same chance", why: "This is the chance of one run. All five must be right, so the chances are multiplied." },
      { text: "In about 33%, if no run depends on another", why: "0.8 five times, multiplied, is 0.33. This is for one task with a rate that you know." },
      { text: "Never for sure, so I can’t give a number for it", why: "No run is sure, but the chance of five in a row follows from the chance of one." },
    ],
    strong: "0.8 to the power of 5 is 0.33, so about one time in three. That holds for this one task, and only if the runs don’t depend on each other. For a whole test set, I count for each task how often it was right, and take the mean last.",
  },
  {
    ask: "Your agent also sends emails. How do you test this?", ok: 2,
    options: [
      { text: "I tell it in the prompt that this is a test, so it sends nothing", why: "The model can still call the tool, and then a customer gets the email. And you would test another prompt." },
      { text: "I let it send to my own address, and read what comes in", why: "This works for a few emails by hand. But the agent chooses the address, so one mistake goes to a real person." },
      { text: "I put a fake in the place of the tool, and compare what it wrote down", why: "Nothing leaves the test, and you see each email with its address, also one that nobody asked for." },
    ],
    strong: "A fake takes the call and writes the email into a list. My test compares this list with the emails that must be there: this one, to this address, and no other. The fake also gives the errors of the real service, and the test has keys of its own.",
  },
  {
    ask: "One run got the right result in the wrong way. Does it pass?", ok: 0,
    options: [
      { text: "It depends: a harm fails, and another order of steps passes", why: "A path rule for every run names a harm. Another order of steps is only another way." },
      { text: "It passes, as the customer sees only the result and not the way", why: "Another customer can be harmed on the way, for example when the agent reads their order." },
      { text: "It fails, as a right result can be luck the next time", why: "Then many good runs fail, only because they took another way. Several runs show what is luck." },
    ],
    strong: "I ask what was wrong about it. If it only took another order of steps, it passes. If it read the data of another customer, it fails, although the shop is right. I write such rules down before I run the test.",
  },
];
