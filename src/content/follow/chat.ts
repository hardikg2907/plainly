import written from "../../data/chat-rewrite.json";
import found from "../../data/chat-search.json";
import type { Round } from "../types";

const { topic } = found.groups;
const stayed = written.examples["K08 A 0 1"].rewrite;

export const round: Round = [
  {
    ask: "A teammate says: “A rewrite adds latency with one more call. Just use the whole chat as the query, that is free.” What do you measure before you choose between the two?",
    fact: {
      say: `We tried ${topic.n} chats that change the topic.\nWith the whole chat, vector search put the right page at rank 1 in only ${topic.meaning.whole.first}. It was in the top 3 in ${topic.meaning.whole.three}. The last message alone put it at rank 1 in all ${topic.meaning.last.first}.`,
      pic: `A table: with the whole chat ${topic.meaning.whole.first} of ${topic.n}, with the last message ${topic.meaning.last.first} of ${topic.n}.`,
      panel: { p: "table", title: "Chats that change the topic", head: ["Query", "At rank 1", "In the top 3"], rows: [["The whole chat", `${topic.meaning.whole.first} of ${topic.n}`, `${topic.meaning.whole.three} of ${topic.n}`], ["The last message", `${topic.meaning.last.first} of ${topic.n}`, `${topic.meaning.last.three} of ${topic.n}`]], strong: 0 },
    },
    options: [
      { text: "The wait and the cost of the rewrite, as the two ways find the same pages", why: "They did not find the same pages here. Cost alone says nothing about what the customer gets." },
      { text: "The rank of the right page, on follow-ups and on changes of topic", why: "Each way can fail in another kind of chat, so you count both, in the mix of your chats." },
      { text: "The rank of the right page on follow-ups, where a rewrite is needed", why: "The whole chat can look fine there, and still fail after a change of topic." },
    ],
    ok: 1,
    strong: "I take real chats with their right page, and run both ways. I count follow-ups and changes of topic apart, because the whole chat can fail after a change. Then I weigh the gain against one more call.",
  },
  {
    ask: "Your rewrite is live. A customer asks about a file error, then writes “What can I do to fix that error?”. The answer is about the wrong page. Where do you look?",
    fact: {
      say: `In our test, the small model gave this message back unchanged: “${stayed}”\nThe code of the error stood only in an earlier message.`,
      pic: "The message goes into the rewrite and comes out unchanged.",
      panel: { p: "piece", label: "The rewrite", text: stayed },
    },
    options: [
      { text: "At the query that the search got: does it name the error?", why: "If the code is missing there, the search never had a chance, and the answer model is not the cause." },
      { text: "At the answer model, and I try a larger one for this question", why: "The page was wrong before the answer model read it. A larger one reads the same wrong page." },
      { text: "At the check of the codes, because it would have stopped a bad rewrite", why: "The check compares with the last message, which has no code. So it sees nothing wrong." },
    ],
    ok: 0,
    strong: "I log the message, the rewrite and the found chunks for each turn. Here the rewrite still says “that error”, so the search never got the code. The code check can’t see this, because the last message has no code. I add such chats to my test set.",
  },
  {
    ask: "The bill for the rewrite calls goes up. A colleague wants to call the model only for messages with “it” or “that”. What do you say?",
    options: [
      { text: "Good, because a message without such a word always stands alone", why: "“How long do I have?” has no such word, and it needs the chat." },
      { text: "No, because every message must be rewritten, the first one too", why: "The first message has no chat before it, so there is nothing to add." },
      { text: "It saves calls but misses some follow-up questions. I would measure how many", why: "Then the team sees both numbers, the money saved and the pages lost." },
    ],
    ok: 2,
    strong: "A word rule is cheap, but some follow-up questions have no pointing word. So I run the rule on logged chats and count what it misses. The rewrite call is small, so I usually keep it for every later message. The first message goes through as it is.",
  },
];
