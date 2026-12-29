import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You say that you test the judge on graded replies. Which number do you show your team?", ok: 2,
    options: [
      { text: "The share of replies where the judge agrees with the grades", why: "A judge that passes everything agrees on every good reply. With many good ones, this share looks high and says little." },
      { text: "The pass rate that the judge gives on the new replies", why: "That is what you want to know about your app. It says nothing about whether the judge is right." },
      { text: "Two shares: good replies passed, and bad replies failed", why: "Each rate shows one kind of mistake. You see at once which one the judge makes." },
    ],
    strong: "I show TPR and TNR: how many good replies it passes, and how many bad ones it fails. I give each one with its number of replies, as a few replies give a wide range.",
  },
  {
    ask: "Your judge has a TPR of 100% and a TNR of 47%. Is it of any use?", ok: 1,
    options: [
      { text: "Yes: let its PASS ship a reply, as it passes every good one", why: "It also passes over half of the bad replies, so its PASS says little." },
      { text: "Partly: use its FAIL, and don’t trust its PASS", why: "It stopped no good reply in the test, and all that it failed was bad. A PASS lets many bad ones through." },
      { text: "No: a judge that misses half of the bad ones is of no use", why: "All that it failed in the test was bad. That is worth something, when a person looks at those." },
    ],
    strong: "Partly. All that it failed in my test was bad, so a person looks at what it fails. When most replies are good, even a few good replies that it stops can be most of its FAILs. Its PASS can’t clear a reply, as it lets over half of the bad ones through.",
  },
  {
    ask: "Your judge gets a yes on both limits. Do you now trust it on live replies?", ok: 1,
    options: [
      { text: "Yes: a judge that passed its test works on any reply", why: "Its test used test cases, with their right answers. Live messages have none, and the judge then works differently." },
      { text: "Only if I tested it with what it gets on live replies", why: "A judge that needs the right answer can’t run there. Test the prompt that live replies will use, and test it again after a change." },
      { text: "Yes, if it also gives a reason with each of its verdicts", why: "A reason can read well and be false. It does not show that the verdict is right." },
    ],
    strong: "Only with the same inputs as in its test, and on replies like the graded ones. Live replies have no right answer, so I validate a judge that works without one. I grade some new replies now and then, and check again after a new prompt or model.",
  },
];
