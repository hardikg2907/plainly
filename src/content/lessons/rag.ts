import answers from "../../data/answers.json";
import { data, tokensPerPage } from "../../lib/search";
import type { Lesson } from "../types";

const q = answers.question;
const all = data.pages.length * tokensPerPage;
const big = 5000 * tokensPerPage;
const say = (n: number) => (Math.round(n / 100) * 100).toLocaleString("en-US");

export const rag: Lesson = {
  id: "rag", chapter: "search", title: "Why assistants make things up", minutes: 12, question: "rag",
  steps: [
    {
      kind: "choice",
      teach: ["You start work at Deskly, a small online shop. Last month it added an AI assistant that answers customers.", "A customer opened a pair of earbuds and wants to return them. The help page says that opened earbuds have **14 days**."],
      ask: "The assistant says 30 days. Where did that number come from?",
      options: ["It read the help page and made a mistake", "It never saw the help page, so it wrote what sounds likely", "The help page changed yesterday"], ok: 1,
      hint: "Look at the diagram. Is there a line from the help page to the assistant?",
      then: ["The assistant uses a [[model|language model]]. The model learned from a huge amount of text, and then its training stopped. Nobody showed it Deskly’s pages.", "So it wrote a common return time. When a model writes something false that sounds right, we call it a [[hallucination]]."],
      keep: "The model does not know your documents. It writes what sounds likely.",
      pipe: { show: ["question", "model", "answer"], focus: "model" },
      panel: { p: "chat", q, a: answers.none, tone: "bad", source: `A real answer from a small model, ${answers.model}` },
    },
    {
      kind: "choice",
      ask: "What is the simplest way to get the right answer?",
      options: ["Train the model again on the help pages", "Send the help page together with the question", "Tell the model to be more careful"], ok: 1,
      hint: "The model can read whatever you send it.",
      then: ["You send the question and the right page in one message. Everything you send in one call is the [[prompt]].", "Training again is slow, and you would repeat it each time a page changes. “Be careful” adds no new facts."],
      keep: "Put the right page into the prompt, next to the question.",
      pipe: { show: ["question", "model", "answer"], focus: "question" },
      panel: { p: "page", id: "refund-policy" },
      pipeAfter: { show: ["question", "pages", "prompt", "model", "answer"], focus: "prompt" },
      panelAfter: { p: "chat", q, a: answers.right, tone: "ok", page: "refund-policy", source: "The same model, now with the refund page" },
    },
    {
      kind: "choice",
      teach: [`Models count text in [[token|tokens]]. One token is about four characters. All ${data.pages.length} Deskly pages together are about ${say(all)} tokens.`],
      ask: "A bigger company has 5,000 pages like these. What happens if you send all of them with every question?",
      options: ["Nothing special, models can read everything", "They may not fit, and each question gets slower and costs more", "The answers get better, because the model sees more"], ok: 1,
      hint: "Move the slider to 5,000 pages and watch the limit.",
      then: [`Every model has a limit on the text in one call, the [[context-window|context window]]. Many models stop near 200,000 tokens, and some allow more. 5,000 pages are about ${say(big)}.`, "Even when all of it fits, you pay for each token on each question. Extra pages can also distract the model."],
      keep: "You can’t send everything. It may not fit, and you pay for all of it each time.",
      pipe: { show: ["question", "pages", "prompt", "model", "answer"], focus: "prompt" },
      panel: { p: "tokens" },
      panelAfter: { p: "tokens", at: 5000 },
    },
    {
      kind: "order",
      teach: ["So you send only the few pages that matter. You need a step that finds them."],
      ask: "Put the four steps in order.",
      items: ["A customer asks a question", "Search finds the pages that match", "The question and those pages go into the prompt", "The model writes an answer from the pages"],
      hint: "You can only fill the prompt after you know which pages match.",
      then: ["This is [[rag|retrieval-augmented generation]], or **RAG**. Retrieval means you find the text. Augmented means you add it to the prompt. Generation means the model writes the answer."],
      keep: "RAG: find the pages, add them to the prompt, then let the model write.",
      pipe: { show: ["question", "pages", "prompt", "model", "answer"], focus: "pages" },
      pipeAfter: { show: ["question", "pages", "search", "prompt", "model", "answer"], focus: "search" },
    },
    {
      kind: "choice",
      ask: "Now search makes a mistake and returns the guarantee page. What will the model do?",
      options: ["Say that it doesn’t know", "Answer anyway", "Search again by itself"], ok: 1,
      hint: "The page is the only thing that changed. The model still writes what sounds likely.",
      then: ["It answered, and it sounds sure. But read the guarantee page: it says nothing about returns. The model made the number up again, and this time it was right only by luck.", "A RAG system is only as good as its search. That is why this whole chapter is about search."],
      keep: "Wrong page in, wrong answer out, and it still sounds sure.",
      pipe: { show: ["question", "pages", "search", "prompt", "model", "answer"], focus: "search", notes: { search: { t: "wrong page", tone: "bad" } } },
      panel: { p: "page", id: "warranty" },
      panelAfter: { p: "chat", q, a: answers.wrong, tone: "bad", page: "warranty", source: "The same model, with the wrong page" },
    },
    {
      kind: "choice",
      teach: ["You add a rule to the prompt: “Use only the page below. If the page does not answer the question, say that you don’t know.”"],
      ask: "Does this rule solve the problem?",
      options: ["Yes, the model must follow it", "It helps, but you can’t rely on it alone", "No, models ignore all rules"], ok: 1,
      hint: "A rule in a prompt is a request. It is not code.",
      then: ["Our small model had the rule and still did not say “I don’t know”. Larger models follow rules better, but none of them do it every time.", "So you also show the source page with each answer, and you test the whole system."],
      keep: "Ask for “I don’t know”, but also show sources and test.",
      pipe: { show: ["question", "pages", "search", "prompt", "model", "answer"], focus: "prompt", notes: { prompt: { t: "with a rule" } } },
      panel: { p: "chat", q, page: "warranty", rule: true, source: "The wrong page again, now with the rule" },
      panelAfter: { p: "chat", q, a: answers.wrongWithRule, tone: "bad", page: "warranty", rule: true, source: "The wrong page again, now with the rule" },
    },
    {
      kind: "choice",
      teach: ["RAG is not the answer to everything. Interviewers like to check that you know when to leave it out."],
      ask: "Which customer question does not need RAG?",
      options: ["Can I return a gift card?", "Where is my order 8812?", "Do you deliver to Nepal?"], ok: 1,
      hint: "Which answer is stored as a row in a database?",
      then: ["Order 8812 is one row in a database. Normal code looks it up by its number, and that is exact and cheap.", "RAG is for answers that are written somewhere in text. If you have only a few short pages, you can also skip search and send them all."],
      keep: "Rows in a database need a lookup, not RAG.",
      pipe: { show: ["question", "pages", "search", "prompt", "model", "answer"] },
      panelAfter: { p: "table", title: "First ask where the answer lives", head: ["Question", "The answer lives in", "Use"], strong: 1, rows: [
        ["Can I return a gift card?", "The help page “Refund policy”", "RAG"],
        ["Where is my order 8812?", "One row in the orders table", "A database lookup"],
        ["Do you deliver to Nepal?", "The help page “Countries we deliver to”", "RAG"],
      ] },
    },
  ],
  links: [
    { title: "What is Retrieval-Augmented Generation (RAG)?", from: "IBM Technology", url: "https://www.youtube.com/watch?v=T-D1OfcDW1M", type: "Video", length: "7 min", why: "The same idea, drawn on a board." },
  ],
};
