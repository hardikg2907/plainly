import type { Round } from "../types";

export const round: Round = [
  {
    ask: "Why pass or fail, and not a mark from 1 to 5?", ok: 1,
    options: [
      { text: "Because a model can’t give a mark from 1 to 5", why: "A model can, and some teams use such marks. The point is what the mark tells you." },
      { text: "Because a fail on one question says what to repair", why: "A fail names the thing that went wrong, and neighbouring marks are hard to tell apart." },
      { text: "Because pass or fail is always more accurate than a scale", why: "That is not shown. A study of model graders found that a scale followed people better." },
    ],
    strong: "I start with pass or fail for one named failure, as a fail then says what to repair. A scale can work when each step has its own written rule.",
  },
  {
    ask: "The reply is close to the reference answer. Is it right?", ok: 2,
    options: [
      { text: "Yes, if the score is above the threshold that we chose", why: "A wrong date keeps almost every word, so it can pass the threshold." },
      { text: "Yes, if it was close in words and also in embeddings", why: "Both scores measure how alike two texts are. A wrong copy can score high on both." },
      { text: "Not always: a wrong fact barely moves the score", why: "A reply can share nearly every word and still say the wrong year." },
    ],
    strong: "Not necessarily. Likeness says that two texts look alike. I check the facts that must hold, one by one.",
  },
  {
    ask: "A check fails good replies. Do you repair the check or the prompt?", ok: 0,
    options: [
      { text: "Read the replies that fail, and then decide", why: "Either one can be wrong. Only the replies show whether the check or the model is." },
      { text: "The check, as it is the check that fails them", why: "A reply that the check fails can be bad. Read it before you decide." },
      { text: "The prompt, so that replies never use the words that fail", why: "A good reply may need these words. You would make the replies worse to suit the check." },
    ],
    strong: "I read the replies that fail. When they are right, the check is wrong, so I change its rule and test it on other replies. When they are wrong, I repair the prompt.",
  },
];
