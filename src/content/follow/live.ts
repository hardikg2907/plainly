import type { Round } from "../types";

export const round: Round = [
  {
    ask: "Only 1% of users click thumbs down. What is that worth?", ok: 2,
    options: [
      { text: "It shows that 99 of 100 users are happy with the replies", why: "Most users never click, whether they are happy or not. A missing click says nothing." },
      { text: "Very little, so the buttons can go and save space", why: "The few clicks can still point to bad chats, which are worth reading." },
      { text: "A way to find bad chats, and no measure of the quality", why: "Who clicks is not picked by chance, but what they point at can be read and can become a test." },
    ],
    strong: "I read those chats, because they point to failures. I don’t measure quality with them. Few users click, and unhappy ones may click more. For the number, I grade a random sample.",
  },
  {
    ask: "The tests pass, and complaints go up. What changed?", ok: 0,
    options: [
      { text: "Something outside the tests, so I grade today’s replies", why: "The tests hold old messages. New kinds, a changed mix or a fault that hits some requests can all pass them by." },
      { text: "Nothing, as the tests are what tell us that the app works", why: "A test that did not fall proves little, and the complaints are a sign of their own." },
      { text: "The model, since providers change models behind a name", why: "That is one cause of several. The tests would often see it, and nothing yet points to it." },
    ],
    strong: "I count complaints per 1,000 chats first. If the share rose, the passed tests prove little. So I grade a random sample of today’s messages, and look for new kinds or a changed mix.",
  },
  {
    ask: "Your alert comes every week for nothing. What do you change?", ok: 1,
    options: [
      { text: "I lower the line until the alerts stop coming", why: "A line moved by feel also hides real falls. It needs a rule and a test on quiet days." },
      { text: "I draw it from normal weeks, by a rule, and try it", why: "A line from the luck of the sample, over 7 days, and tried on quiet days, rarely rings for nothing." },
      { text: "I read an alert only when a complaint comes with it", why: "Then a fall with no complaints stays unseen, and the alerts are still noise." },
    ],
    strong: "I check how the line was set. It may be picked by hand, drawn from another grader, or from one day alone. I set it 3 standard errors under the normal share of the same grader, over 7 days, and try it on simulated quiet days.",
  },
];
