import type { Round } from "../types";

export const round: Round = [
  {
    ask: "You have no users yet: where do the inputs come from?", ok: 1,
    options: [
      { text: "From one request to a model for 500 customer messages", why: "One plain request tends to give the same kind again and again. You get many inputs and few new failures." },
      { text: "From inputs that I plan along what can differ", why: "Who asks, about what and how clearly: each mix gives another kind of message, so more modes can show." },
      { text: "From nowhere: I wait for real users and read then", why: "Then the first users find your failures. You can read replies before they come." },
    ],
    strong: "I write synthetic inputs. I first pick what can differ, such as who asks, about what and how clearly. A model writes one message for each mix. They show how the app fails, and not how often.",
  },
  {
    ask: "Who decides what is right, when two people differ?", ok: 0,
    options: [
      { text: "One domain expert, who then writes the missing sentence", why: "Somebody who knows the job decides, and the rule grows, so the same doubt does not come back." },
      { text: "The most senior person, who decides each case as it comes", why: "A decision that is not written helps one reply only. The next person has the same doubt." },
      { text: "A vote of the whole team on each reply that they differ on", why: "A vote gives a grade, and not a reason. It is slow, and the next reply needs a new vote." },
    ],
    strong: "One person who knows the job decides. Then we add a sentence to the rules, so that such a reply gets one grade next time. I check the agreement on 30 replies or more.",
  },
  {
    ask: "When is the set old?", ok: 2,
    options: [
      { text: "When three months have passed, whatever has happened", why: "A date says nothing about your app. It can be old after a week, or fine after a year." },
      { text: "When all of its cases have passed two times in a row", why: "Passing shows that these failures are gone for now. It says nothing about new ones." },
      { text: "When a live failure has a mode that no case looks for", why: "The set was built from the failures that you saw. A new mode is one that it can’t catch." },
    ],
    strong: "When live failures have modes that the set does not have. So I keep reading, and read again after a new prompt, model or feature. Then I add cases for the new modes.",
  },
];
