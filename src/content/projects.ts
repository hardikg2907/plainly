import { data, recall, type Method } from "../lib/search";
import type { Project } from "./types";

const row = (name: string, m: Method) => {
  const cell = (r: { hits: number; n: number }) => `${r.hits}/${r.n}`.padEnd(8);
  return `${name.padEnd(26)}${cell(recall(m, "plain"))}${cell(recall(m, "code"))}${cell(recall(m))}`.trimEnd();
};
const count = data.sets.section.chunks.length;

export const PROJECTS: Project[] = [
  {
    id: "help-centre", chapter: "search", art: "rag", title: "Ask the help centre", size: "Small", time: "An evening",
    line: `Build the assistant from the lessons as a small program that answers from ${data.pages.length} help pages.`,
    builds: ["You type a question. The program finds the top chunks, sends them to a model, and prints a short answer with its source. When no page has the answer, it says so."],
    example: "$ python ask.py \"I opened the earbuds. How many days do I have?\"\n\nYou have 14 days to return opened earbuds.\nSource: Refund policy, Opened items\n\n$ python ask.py \"Do you sell bicycles?\"\n\nI can’t find this in our help pages.",
    must: ["It cuts the pages by section and keeps the page title on each chunk.", "It answers with the name of the page and section it used.", "It says that it can’t find an answer when the pages don’t have one.", "You ran `check.py`, and you know your recall@3 for plain and code questions. That is how often the right page is in the top 3 results.", "A README explains how to run it and one choice you made."],
    more: ["Add [[keyword|keyword search]] and fuse the two lists with [[rrf|RRF]].", "Print the prompt with a `--show` flag, so you can see what the model received.", "Stream the answer word by word."],
    withAI: ["Write one page first: what goes in, what comes out, and how you will check it. Give that page to the tool.", "Build one step at a time: chunk the pages, make the [[embedding|embeddings]], search, answer. Run each step before the next one.", "Read every line until you can explain it. Then change one thing by hand to prove it."],
    byHand: ["Start with keyword search only. It needs no model, and it already works for codes.", `Keep the vectors in a list and compare them all. ${count} chunks don’t need a vector database.`],
    review: ["Does it run in five minutes from the README?", "Does it refuse a question that the pages can’t answer?", "Can you say why you chunked the pages the way you did?"],
    talk: ["Why did you choose this chunk size?", "Show me a question that your search gets wrong. Why does it fail?", "What changes with 100,000 pages?"],
    links: [{ title: "Code a simple RAG from scratch", from: "Hugging Face", url: "https://huggingface.co/blog/ngxson/make-your-own-rag", type: "Article", length: "10 min", why: "A small RAG in Python with a local model and no framework." }],
  },
  {
    id: "prove-it", chapter: "search", art: "measure", title: "Make it better, and prove it", size: "Medium", time: "A weekend",
    line: "Improve the search in three steps, and write a one-page report that a team could trust.",
    builds: ["You start with your first project or any simple search over the same pages. You change one thing at a time, measure each change, and keep only what helps. The report is as important as the code."],
    example: `change                    plain   code    all\n${row("vector search only", "meaning")}\n${row("+ keyword, fused (RRF)", "position")}\n+ your next idea          ?       ?       ?\n\nDecision: ...\nBecause: ...\nWhat got worse: ...`,
    must: ["You wrote at least 10 new questions that are not in the pack, and three of them have no answer in the pages.", "You measured at least three versions on the same questions.", "The report shows each group of questions, not only the total.", "You name one thing that got worse.", "One command runs the whole test again."],
    more: ["Add a [[reranker]], and measure how much slower each question gets.", "Test the answers too: is every claim in the page that the model received?", "Run the test automatically on every change."],
    withAI: ["Ask the tool to write the test runner first, before any improvement.", "Ask it to argue against your result: “What could make this score wrong?”", "Don’t let it write all test questions. It often copies words from the pages."],
    byHand: ["Write [[recall|recall@k]] and [[mrr|MRR]] yourself. They are short, and then you know what the number means.", "Read ten failures one by one, and write down the reason for each. The next idea is usually in that list."],
    review: ["Can another person repeat the numbers?", "Was only one thing changed at a time?", "Is the decision clear, with a reason and a cost?"],
    talk: ["Your total went up. Why would you still not ship it?", "How do you know that your test questions are fair?", "Which failure was the most surprising?"],
    links: [{ title: "Your AI Product Needs Evals", from: "Hamel Husain", url: "https://hamel.dev/blog/posts/evals/", type: "Article", length: "17 min", why: "How real teams test AI features, in three levels." }],
  },
  {
    id: "your-docs", chapter: "search", art: "chunk", title: "Ask your own documents", size: "Large", time: "One to two weeks",
    line: "Ship a small web app that other people can use, over documents that you care about.",
    builds: ["Pick documents you know well: your study notes, the docs of a tool you use, or public rules. People open a link, ask a question, and get an answer with sources they can click."],
    example: "Ideas\n  Your study notes, as a tutor that quotes you\n  The docs of one library, for one version\n  Public tax or visa rules, with links to each rule\n  A game’s rule book, for arguments at the table",
    must: ["Other people can open it with a link.", "Each answer shows its sources, and a click opens the exact text.", "New documents go in without a restart.", "It has a limit on questions per person, so a bot can’t spend your money.", "The API key stays on the server.", "You have a test set of at least 30 questions, and the README shows your scores."],
    more: ["Let people upload their own files, and keep each person’s files private.", "Save each request with its chunks, prompt, time and cost, so you can read what happened.", "Add a “this is wrong” button, and turn each click into a test question."],
    withAI: ["Ask for a plan with small steps, and check each step in the running app.", "Ask the tool to review its own code for leaked keys and for private files that others can open. Then check it yourself.", "Keep a short list of what the tool got wrong. It makes a good interview story."],
    byHand: ["Postgres with pgvector is enough for the data. You don’t need a new database.", "Put the app in a container early, so your laptop and the server behave the same."],
    review: ["Would a stranger understand it in one minute?", "What happens with an empty question, a very long one, or an attack such as “ignore your instructions”?", "Do you know what one question costs?"],
    talk: ["Walk me through one question, from the click to the answer.", "A user says an answer is wrong. What do you do first?", "What would you change for 1,000 users a day?"],
    links: [],
  },
  {
    id: "tiny-lm", chapter: "internals", art: "training", title: "Train a tiny language model", size: "Medium", time: "A weekend",
    line: "Join the parts of this chapter into one small model, and train it on a text that you choose.",
    builds: ["One program learns a tokenizer from your text, trains a small [[transformer]], and shows two losses while it runs: on the training text, and on text that it kept aside. A second one loads the best model and writes.", "Start with our text. The file holds it as token IDs: train on `pages` and `lessons`, and keep `kept_lesson` aside. With these IDs, you can compare your losses with ours. Losses compare only with the same tokenizer.", "Then use your own tokenizer. To get our text back, join the entries of `vocab` that the IDs name. After that, take a text of your own: notes, a free book, or the docs of a tool. It runs on a laptop without a GPU. Our run took about two minutes."],
    example: "$ python train.py tiny_text.json\n\nstep 300: training loss 2.92, validation loss 3.50\nstep 600: training loss 2.44, validation loss 3.38\nstep 900: training loss 2.14, validation loss 3.47\nSaved: the model of step 600\n\n$ python write.py \"Your lamp\"\n\nYour lamp pages to writtod “Pyrike”, and exactly without it.",
    must: ["The tokenizer, the attention and the training loop are your own code. A library such as PyTorch may calculate the gradients.", "A test shows that no token sees a later one: change the last token, and the logits of all tokens before it stay the same.", "The program prints the training loss and the validation loss, and saves the model with the lowest validation loss.", "It compares the model with a blind guess and with counting pairs of tokens, on the same text that was kept aside. Mix the counts of pairs with the counts of single tokens. Else a pair that was never seen has the probability 0, and its loss is infinite.", "The README shows three things that the model wrote badly, and says for each one what you think is the reason."],
    more: ["Write with a [[kv-cache|KV cache]], and measure how much faster it gets. As long as the text fits into the [[context-window|context window]], the logits must stay the same, up to rounding.", "Train the same model, with the same tokenizer, on ten times as much text, and compare the lowest validation losses on the same kept-aside text.", "Take a small finished base model, [[fine-tuning|fine-tune]] it on your text, and compare what the two write. Their losses do not compare, because the tokenizers differ."],
    withAI: ["Build one part at a time, with a test for each: tokenizer, attention, loss, training loop. A mistake in a model gives no error, only a worse loss.", "Ask the tool to write the test for the mask before the attention itself.", "Before the long run, let the model learn one short sentence by heart. If its loss does not come close to 0, a part is broken."],
    byHand: ["The lesson on training has a program for a part of this. Write yours first, and then compare.", "Take your code from the lessons, and write the same thing with PyTorch. Compare both on one short text, number by number.", "Start with 2 layers, 4 heads and vectors of 64 numbers. That is large enough to learn and small enough to wait for."],
    review: ["Is the text that was kept aside really new, with no copy of it in the training text?", "Is the first loss near a blind guess, the ln of the vocabulary size?", "Can you say at which step you stopped, and why?"],
    talk: ["Walk me through one training step, from the text to the changed parameters.", "Your training loss falls and the validation loss rises. What happens, and what do you do?", "Why does your model write words, and still no sense?"],
    links: [{ title: "Let’s build GPT: from scratch, in code, spelled out", from: "Andrej Karpathy", url: "https://www.youtube.com/watch?v=kCc8FmEb1nY", type: "Video", length: "1 h 56 min", why: "Builds a small transformer line by line, and trains it on Shakespeare." }],
  },
];
export const projectOf = (id: string) => PROJECTS.find((p) => p.id === id);
