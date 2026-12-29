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
      { text: "Something outside the tests, so I read the complaints", why: "The tests hold old messages. New kinds, a changed mix or a fault that hits some requests can all pass them by." },
      { text: "Nothing, as the tests are what tell us that the app works", why: "A test that did not fall proves little, and the complaints are a sign of their own." },
      { text: "The model, since providers change models behind a name", why: "That is one cause of several. The tests would often see it, and nothing yet points to it." },
    ],
    strong: "I count complaints per 1,000 chats first. If the share rose, I read some with their traces, and look at releases, settings, pages and the provider’s status page. Then I grade a random sample for new kinds or a changed mix. Counts by code, each hour, would show a short fault.",
  },
  {
    ask: "Your alert comes every week for nothing. What do you change?", ok: 1,
    options: [
      { text: "I turn the alert off, and wait for complaints instead", why: "A fall that users don’t report then stays unseen, and first complaints look like noise." },
      { text: "I try the rule on past quiet weeks, and fit the line", why: "Real days differ more than the formula expects. A line that fits your own quiet weeks alerts less for nothing." },
      { text: "I read an alert only when a complaint comes with it", why: "Then a fall with no complaints stays unseen, and the alerts are still noise." },
    ],
    strong: "I check how the line was set: by hand, from another grader or from one day alone. I set it under the normal share of the same grader, over 7 days. Then I try it on my own past quiet weeks, and move it down until it stops alerting for nothing. I grade at most one reply from a chat.",
  },
];
