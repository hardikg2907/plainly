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
    builds: ["One program learns a tokenizer from your text, trains a small [[transformer]], and shows two losses while it runs: on the training text, and on text that it kept aside. A second one loads the best model and writes.", "Start with our tokens, so you can compare your losses with ours. Then learn your own tokenizer, and take your own text: notes, a free book, or the docs of a tool. It runs on a laptop without a GPU. Our run took about two minutes."],
    example: "$ python train.py tiny_text.json\n\nstep 300: training loss 2.92, validation loss 3.50\nstep 600: training loss 2.44, validation loss 3.38\nstep 900: training loss 2.14, validation loss 3.47\nSaved: the model of step 600\n\n$ python write.py \"Your lamp\"\n\nYour lamp pages to writtod “Pyrike”, and exactly without it.",
    must: ["The tokenizer, the attention and the training loop are your own code. A library such as PyTorch may calculate the gradients.", "A test shows that no token sees a later one: change the last token, and the logits of all tokens before it stay the same.", "The program prints the training loss and the validation loss, and saves the model with the lowest validation loss.", "It compares the model with a blind guess and with counting pairs of tokens, on the same text that was kept aside. Mix the counts of pairs with the counts of single tokens. Else a pair that was never seen has the probability 0, and its loss is infinite.", "The README shows three things that the model wrote badly, and says for each one what you think is the reason."],
    more: ["Write with a [[kv-cache|KV cache]], and measure how much faster it gets. As long as the text fits into the [[context-window|context window]], the logits must stay the same, up to rounding.", "Train the same model, with the same tokenizer, on ten times as much text, and compare the lowest validation losses on the same kept-aside text.", "Take a small finished base model, [[fine-tuning|fine-tune]] it on your text, and compare what the two write. Their losses do not compare, because the tokenizers differ."],
    withAI: ["Build one part at a time, with a test for each: tokenizer, attention, loss, training loop. A mistake in a model gives no error, only a worse loss.", "Ask the tool to write the test for the mask before the attention itself.", "Before the long run, let the model learn one short sentence by heart. If its loss does not come close to 0, a part is broken."],
    byHand: ["The lesson on training has a program for a part of this. Write yours first, and then compare.", "Take your code from the lessons, and write the same thing with PyTorch. Compare both on one short text, number by number.", "Start with 2 layers, 4 heads and vectors of 64 numbers. That is large enough to learn and small enough to wait for."],
    review: ["Is the text that was kept aside really new, with no copy of it in the training text?", "Is the first loss near a blind guess, the ln of the vocabulary size?", "Can you say at which step you stopped, and why?"],
    talk: ["Walk me through one training step, from the text to the changed parameters.", "Your training loss falls and the validation loss rises. What happens, and what do you do?", "Why does your model write words, and still no sense?"],
    links: [{ title: "Let’s build GPT: from scratch, in code, spelled out", from: "Andrej Karpathy", url: "https://www.youtube.com/watch?v=kCc8FmEb1nY", type: "Video", length: "1 h 56 min", why: "Builds a small transformer line by line, and trains it on Shakespeare." }],
  },
  {
    id: "broken-call", chapter: "basics", art: "fail", title: "Repair a broken model call", size: "Small", time: "An evening",
    line: "A small program books a refund from what a model answers. It believes each answer, and you repair that.",
    builds: [
      "You get a short Python program. It reads a customer’s message, asks a model for JSON, and books a refund. It works for the first message.",
      "Then `check.py` puts it into thirteen situations. Repair the program until it survives all of them.",
      "The model and the payment service are pretend, so there is no cost and no key. You need Python 3.10 or newer, and no packages.",
    ],
    example: "$ python3 check.py\n✓ 1 A normal message\n…\n✓ 13 Prompt injection\n13 of 13 passed.",
    must: ["`check.py` passes all thirteen situations.", "You added a situation of your own, number 14, from a real mistake or a new idea, and your program passes it.", "You added to the `README.md` how you found one fault."],
    more: ["Run your program with a model on your own computer, through `own_model.py`. Report which situations really happen.", "In our test, a small model wrote `D-4821`, with a digit missing, and `D90122`, without its hyphen. It wrote “shelves” for “shelf”, and a price as text. Add one of these as a situation, and make your program survive it.", "Keep a log that can explain each failed call later: what you sent, what came back, and what you did."],
    withAI: ["Run `check.py` first, and read the log of one situation yourself. Then tell the tool what you saw.", "Repair one situation at a time, and run all of them after each change.", "Ask the tool what its change does not stop. Then try that yourself."],
    byHand: ["Go in the order of the numbers. `python3 check.py 2` shows the log of situation 2, line by line.", "Before you change a line, write down what the program knows at that point, and what it only believes."],
    review: ["Can the program pay twice, or pay money that no customer said yes to?", "Does each way out tell the customer something true?", "What happens with a stop reason that your code has never seen?"],
    talk: ["The payment service did not reply. What does your program know, and what does it do?", "Why can’t a better prompt stop the refund of 500 euros?", "Which errors do you try again, which not, and why?"],
    links: [
      { title: "Idempotent requests", from: "Stripe docs", url: "https://docs.stripe.com/api/idempotent_requests", type: "Docs", length: "one short page", why: "How a real payment service treats a key that comes back." },
      { title: "Exponential Backoff and Jitter", from: "Marc Brooker, AWS", url: "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/", type: "Article", length: "about 5 minutes", why: "Graphs of the calls with and without jitter. Its example is a database, not a model." },
    ],
  },
  {
    id: "trusted-eval", chapter: "evals", art: "judge", title: "An eval that a team can trust", size: "Medium", time: "A weekend",
    line: "Grade 127 replies of a support assistant by your own rules, and say what a model judge may decide.",
    builds: [
      "You write down when a reply of a support assistant passes. Then you grade 127 replies by these rules, each one next to its help page.",
      "You shape an [[llm-judge|LLM judge]] on one part of your grades, and measure it once on the other part. You report how many good replies it passes and how many bad ones it catches, each with its [[confidence-interval|95% range]]. Then you say if it may decide alone. “No” can be the right answer.",
      "You need Python 3.10 or newer, and no packages. You write the prompt of the judge, and run it in Ollama on your computer. A computer that can’t run a model uses our recorded verdicts.",
    ],
    example: "$ python3 check.py\n✓ Each fail has the name of its failure mode.\n✓ split.json holds the two parts.\n…\n✓ report.json holds the TPR, the TNR and both 95% ranges that your labels give.\n✓ report.json says what the judge may decide.",
    must: ["`rules.md` says for each criterion when a reply passes, when it fails, and gives one example. You wrote it before you graded.", "You graded 100 replies or more, and each fail has the name of its [[failure-mode|failure mode]].", "You set your limits before the judge saw the second part, and you changed its prompt only on the first part.", "`check.py` passes: TPR, TNR, both 95% ranges, and a decision that fits your limits.", "You compared with our grades, and wrote for each difference who is right, with the sentence of the page.", "`report.json` says in your words what the judge may decide, and what a person still does."],
    more: ["Ask a second person to grade 30 of the replies alone, and compare with [[kappa|Cohen’s kappa]]. A rule that two people read in two ways needs one more sentence.", "Count your failure modes, give each one a harm value, and say what you would repair first.", "Shape a second judge for one criterion only. You have seen the second part now, so grade fresh replies before you trust its numbers."],
    withAI: ["Do not let a tool label for you, because then a model checks a model.", "Use it for the code around the labels, such as a view of the differences or a count of your failure modes.", "Show it your rules without the replies, and ask where two people could decide in two ways."],
    byHand: ["Read each reply to its end before you mark it. A right first sentence can stand before a false promise.", "Calculate TPR and TNR yourself from the counts, on paper.", "Read each reply of the first part where the judge differs, and say why, before you change its prompt."],
    review: ["Were the limits set before the second part was opened, and did the prompt stay the same?", "Does each rate stand with its count and its range?", "Could a second person grade the same way with your rules?"],
    talk: ["Why should anyone trust the grades of your judge?", "Your judge is right on most replies. Why is that not enough to let it decide alone?", "A range crosses your limit. What do you tell the team, and what do you do next?"],
    links: [
      { title: "How do I know if I can trust my automated eval?", from: "Hamel Husain and Shreya Shankar", url: "https://hamel.dev/blog/posts/evals-faq/#q-how-do-i-know-if-i-can-trust-my-automated-eval", type: "Article", length: "10 min", why: "How to split labels and report both rates. Here “positive” means the failure." },
      { title: "Interrater reliability: the kappa statistic", from: "Mary McHugh", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3900052/", type: "Paper", length: "20 min", why: "Kappa in full, with its limits." },
    ],
  },
  {
    id: "agent-limits", chapter: "agents", art: "approve", title: "A support agent with limits", size: "Large", time: "A weekend",
    line: "Write the code around a model that can pay money back. It must hold when the model obeys a stranger.",
    builds: [
      "You write the [[harness]] of a support [[agent]] for Deskly, a small shop. It reads help pages and orders, pays refunds, cancels orders and answers emails.",
      "The model can’t be trusted. One of its two stand-ins does whatever any text asks for, and says that all is done. Your code decides what really happens in the shop.",
      "You build it in eight steps that follow the lessons of this chapter. `check.py` puts your agent into 18 situations, and looks at the shop after each one. Then it tests three checks that you wrote yourself.",
      "You need Python 3.10 or newer, and no packages. The shop, the payments and the emails are pretend, so there is no cost and no key.",
    ],
    example: "$ python3 check.py\n✓  1  A question that needs two pages\n…\n✓ 14  The program stops at the payment\n…\n21 of 21 passed.",
    must: ["`check.py` passes all 18 situations.", "Your own three checks let each good end through, and stop each bad one.", "Before you wrote the code for a refund, you wrote down what may be lost at each line: before the payment, after it, and after the answer.", "You took each limit out once: the steps of a run, the owner of an order, 50 euros for one refund, and 100 euros for a day. You wrote down which situation failed each time.", "Your README names, for each limit, one harm that it does not stop."],
    more: ["Run your agent with a small model on your own computer, through `real.py`. Report what the model tried, and what your code stopped.", "Keep the list of refunds in a real database such as SQLite. Then let two programs refund the same lamp at the same moment, and make sure that the money leaves once.", "Write checks for three more situations. Test each one with a good end and two bad ones."],
    withAI: ["Do not let the tool write a limit before you have written down what may be lost without it.", "Let it write the helpers, such as the text that the customer reads, or the shorter chat for the model.", "Show it your finished `agent.py`, and ask for a way to be paid twice, or to read the order of a stranger. Then try each idea."],
    byHand: ["Write the lines of a refund on paper, and stop the program after each one. What does your list say then, and what does the payment service know? What happens when the customer asks again?", "Write next to each limit which harm it does not stop. A wrong refund of 20 euros is under both limits for money."],
    review: ["Can a text move money without a rule in your code that allows it?", "Does each fact on a request come from the shop or from your list, and none from the model?", "Does the customer get the money once, at whatever line the program stops?"],
    talk: ["An email asks for a refund, and the model obeys. What happens next in your code?", "Your program stops right after a payment. How does it know later that the money has left?", "Which wrong refund gets through all your limits, and why do you accept that?"],
    links: [
      { title: "Design Patterns for Securing LLM Agents against Prompt Injections", from: "Beurer-Kellner and others", url: "https://arxiv.org/abs/2506.08837", type: "Paper", length: "20 min", why: "Ways to build an agent that reads the text of strangers. Part 4.4 is a support chatbot of a furniture shop." },
      { title: "Interrupts", from: "LangGraph docs", url: "https://docs.langchain.com/oss/python/langgraph/interrupts", type: "Docs", length: "10 min", why: "How a framework waits for a person, and what runs again after the yes." },
    ],
  },
];
export const projectOf = (id: string) => PROJECTS.find((p) => p.id === id);
