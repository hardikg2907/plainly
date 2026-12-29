import { FEW, PEEK } from "../../lesson/scenes/abtest.data";
import type { Round } from "../types";

const luck = FEW.range.toFixed(0);

export const round: Round = [
  {
    ask: "Only 300 users will see the change in your test. What do you do?", ok: 1,
    options: [
      { text: `A test with ${FEW.each} users in each group, and ship the leader`, why: `Luck moves the gap by about ${luck} points with ${FEW.each} in each group, so the leader can be either one.` },
      { text: "No A/B test for a small change: test set, replies, some users", why: "Such a test sees only very large gains. Reading and asking show more." },
      { text: "Count each chat, so that 300 users give many more results", why: "Chats of one user are not new users. Counting them finds winners that are not there." },
    ],
    strong: `With 300 users, luck moves the gap by about ${luck} points. So I test no small change that way. I keep the test set, read replies and ask a few users. A big change can still go into an A/B test.`,
  },
  {
    ask: "The new prompt is a winner on day 3. Do you stop the test?", ok: 2,
    options: [
      { text: "Yes, as the range already lies all above 0 on that day", why: "Each look is one more chance for luck. Later days often take the winner back." },
      { text: "Yes, if it is still a winner when I look again on day 4", why: "Day 4 holds the same users and a few more, so it is nearly the same look." },
      { text: "No. I planned the size first, and stop early only for harm", why: "A plan made before the result can’t be moved by a good day." },
    ],
    strong: `No. I chose the size before the start, and I read the main number once, at the end. In a simulation of two equal versions, a daily look found a winner in ${PEEK.daily} of 100 tests, one look in ${PEEK.once}. I stop early for harm.`,
  },
  {
    ask: "The test set says the new prompt is better, and the A/B test says worse. Which one do you believe?", ok: 0,
    options: [
      { text: "For whether it helps users, a sound A/B test, and I read why", why: "It counted real users. Reading then shows what the test set did not ask." },
      { text: "The test set, since each of its answers was checked by hand", why: "It asks its own messages, and it can’t show what users do next." },
      { text: "Always the A/B test, since it uses real users and real chats", why: "A test that is too small, too short or blind to the harm can also mislead." },
    ],
    strong: "For whether it helps users, a sound A/B test: enough users, counted by user, run to the end, with guards. For what must never happen, the must-pass cases. A win does not undo a failed one. Then I read replies to see why they differ.",
  },
];
