import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You can’t tell. How many cases would you need to see a fall of 4 cases in 100?", ok: 1,
    options: [
      { text: "50 cases are enough, if a person checks each one with care", why: "Care makes each mark right, and not the numbers larger. 4 in 100 of 50 cases is 2, and luck moves more than that." },
      { text: "About 200, and many more if other cases change by luck", why: "Only then does the fall show in most tries. When 20 in 100 cases change in all, 12 worse and 8 better, you need about 1,000." },
      { text: "Any number will do, if each case runs 10 times", why: "More runs cut the luck of each case, but the fall is still a few cases. A small set then holds hardly any of them." },
    ],
    strong: "About 200 if only those 4 change, and about 1,000 if 20 in 100 change in all. So my small set can stop large falls. For small ones I read the cases, and run the large set at night.",
  },
  {
    ask: "Which cases may never fail, and how do you make sure of it?", ok: 0,
    options: [
      { text: "Those where one failure does real harm, with a check in code", why: "A broken rule of money or private data costs much. Code around the model can make such a failure impossible." },
      { text: "Every case that has ever failed, with 0 failed runs allowed", why: "Then many cases that come and go by luck stop each change. A failure that is small goes into the quality set." },
      { text: "The cases that the model has passed in every run so far", why: "A pass so far does not say what harm a failure does. A case can pass for weeks and then fail on a refund." },
    ],
    strong: "Cases where one failure does real harm, such as money or private data. A prompt line alone can’t promise that. So code checks the reply before it goes out, and the case tests that code.",
  },
  {
    ask: "The gate is red, and a second run is green. Do you ship?", ok: 2,
    options: [
      { text: "Yes, as the second run shows that the first was bad luck", why: "A second run gives the change one more chance that you did not plan. It shows nothing about which run was lucky." },
      { text: "Yes, if a third run is green as well, so it is two of three", why: "You chose the rule after you saw the red result. Any change can pass, if you run until it does." },
      { text: "No. I planned the runs before, so the red result stands", why: "A result counts as planned. More runs are a new test, for both prompts, with a number fixed before." },
    ],
    strong: "No, I don’t run until green. The number of runs was fixed before, and each failed run counts. If I doubt the run, I plan a new one for both prompts, before I look.",
  },
];
