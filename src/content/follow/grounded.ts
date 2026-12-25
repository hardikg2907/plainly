import measured from "../../data/grounded.json";
import counted from "../../data/rag-tokens.json";
import { data, recall } from "../../lib/search";
import type { Round } from "../types";

const sizes = [3, 10, 20].map((k) => ({ k, found: recall("meaning", undefined, "section", k).hits, tokens: (Math.round((k * counted.all.tokens) / counted.all.pages / 10) * 10).toLocaleString("en-US") }));
const [few, , many] = sizes as [(typeof sizes)[0], (typeof sizes)[0], (typeof sizes)[0]];
const all = data.questions.length;
const { copied, copiedButWrong } = measured.counts.threeQuote.quotes;
const asked = 2 * measured.questions.direct.length * measured.each;

export const round: Round = [
  {
    ask: "You send only a few pages. A teammate wants to send 20 pages with each question, and not 3. What gets better, and what gets worse?", ok: 0,
    fact: {
      say: `We ran our ${all} test questions through vector search again. The right page is in the first 3 for ${few.found} questions, and in the first 20 for ${many.found === all ? "all of them" : many.found}. 20 pages also have about seven times as many tokens.`,
      pic: `A table: ${sizes.map((s) => `${s.k} pages have the right one for ${s.found} of ${all} questions and about ${s.tokens} tokens`).join("; ")}.`,
      panel: { p: "table", title: "Vector search on Deskly’s pages", head: ["Pages in the prompt", "Right page is there", "Tokens, about"], rows: sizes.map((s) => [String(s.k), `${s.found} of ${all}`, s.tokens]) },
    },
    options: [
      { text: "The right page is there more often. But I pay more, and other pages can get in the way", why: "Both sides are true, so only a test of the whole answers can decide." },
      { text: "Everything gets better. The model simply skips the pages that it does not need", why: "It reads all of them, and you pay for all of them. In tests, pages on the same topic made the answers worse." },
      { text: "Nothing gets better. A good search has the right page in its first 3 results anyway", why: `Not always. Here, 3 pages miss it for ${all - few.found} of ${all} questions.` },
    ],
    strong: "With 20 pages, the right one is in the prompt more often. But each question costs more, and pages on the same topic can lead the model away. So I test 3, 5, 10 and 20 pages, and I compare the answers and not only the search. Then I take the smallest number that works.",
  },
  {
    ask: "You also allow “I don’t know”. Now you fear that the assistant says it too often. How do you find out?", ok: 2,
    options: [
      { text: "I count how often it says it each day. When the number goes up, the rule is too strict", why: "The number also goes up when customers ask about things that no page explains. Then the refusals are right." },
      { text: "I ask the model after each “I don’t know” if it was sure", why: "It writes a likely reply again. This does not show if the page had the answer." },
      { text: "I ask questions that our pages answer, and I count the refusals", why: "For these questions, you know that each “I don’t know” is wrong." },
    ],
    strong: "I need questions where I know that the page in the prompt has the answer. Each “I don’t know” there is a wrong refusal. I count them next to the made-up answers, before and after I change the rule. From the live chats, I read some refusals and check if the page was there.",
  },
  {
    ask: "Good. Now it does answer, and users should be able to trust it. How do you show them the source?", ok: 1,
    fact: {
      say: `In a second test, we asked our model ${asked} times for an answer and a quote, with the right page in the prompt. ${copied} quotes stand on a page, word for word. In ${copiedButWrong} of these ${copied}, the answer is still wrong.`,
      pic: `A table: ${asked} answers with a quote, ${copied} with a real quote, and ${copiedButWrong} with a real quote and a wrong answer.`,
      panel: { p: "table", title: "Quotes from our small model", head: ["What we counted", "Answers"], rows: [["All answers", String(asked)], ["The quote is on a page, word for word", String(copied)], ["The quote is real, and the answer is wrong", String(copiedButWrong)]], strong: 2 },
    },
    options: [
      { text: "The model writes the address of the page under its answer, and the user can open it", why: "A model writes likely text, so the address can be wrong. Your code knows the real one." },
      { text: "My code finds the quote on the page and links to it. I also test if the quotes back up the answers", why: "The link always leads to a real sentence, and the test shows how often that sentence fits." },
      { text: "Under each answer, I list all the pages that the search found, so nothing is hidden", why: "The user must then read all of them, and most were not used for the answer." },
    ],
    strong: "The model gives a quote for each claim. My code looks for this quote on the page and makes the link, so a click opens the right sentence. If the quote is not there, I don’t show it as a source. And I test how often the quotes really back up the answers, because a real quote can still be the wrong one.",
  },
];
