import type { Round } from "../types";

export const round: Round = [
  {
    ask: "Your tuned model gets more messages right in total than your long prompt, and it costs less for each call. Do you ship it?", ok: 1,
    options: [
      { text: "Yes, as it wins on both the score and the cost", why: "A total can hide a group, and the cost per call leaves out the place where the model runs." },
      { text: "Not before each group that matters passes its limit", why: "A higher total can stand next to more misses in the one group that must not be missed." },
      { text: "Yes, if the training loss is close to 0", why: "The training loss is about messages that the model has seen. It says nothing about new ones." },
    ],
    strong: "Not from the total alone. I read the score of each group that matters against its limit. Then I test what else the app asks of this model, and I count what it costs to run it.",
  },
  {
    ask: "One group misses its limit. It is rare in your training examples. What do you do?", ok: 0,
    options: [
      { text: "Add new examples of it, then train and test again", why: "New examples of the group give training something to learn from. Only a new test says if it worked." },
      { text: "Copy its test messages into the training data", why: "The score would rise because the model has seen the answers, and not because it learned the group." },
      { text: "Train many more steps on the same examples", why: "More passes over a few examples can overfit, and they add nothing new about the group." },
    ],
    strong: "I add examples of the case that fails, never copies of test messages, train again, and test with new messages. I also check what got worse. Until the group passes, code or a person catches it.",
  },
  {
    ask: "A year later, a better small model comes out. You have your data and your adapter. What do you do?", ok: 2,
    options: [
      { text: "Load your old adapter on top of the new model", why: "The adapter holds changes to the tables of the old model. Another model has other tables." },
      { text: "Switch at once, as a better base gives a better result", why: "A better score elsewhere is no score on your job. The new model has not been trained on it." },
      { text: "Train a new adapter and run the same test set", why: "The data and the test are what you keep. The adapter belongs to one model, so you make a new one." },
    ],
    strong: "I keep the data and the test set, and I first score the new model with a prompt alone. If that is not enough, I train a new adapter on it, and compare both on the same test.",
  },
];
