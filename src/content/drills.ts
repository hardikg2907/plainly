import tokens from "../data/tokens.json";
import { recall } from "../lib/search";
import type { Drill } from "./types";

const router = recall("router"), joined = recall("position"), plain = { r: recall("router", "plain"), j: recall("position", "plain") };

/** A plan for a page in two languages, with the measured factor of the newest of our three tokenizers. */
const plan = { window: 8000, system: 900, answer: 1000, page: 700, questions: 50_000, price: 2, factor: Number((tokens.refund.hi.tokens.qwen / tokens.refund.en.tokens.qwen).toFixed(1)) };
const free = plan.window - plan.system - plan.answer, hindiPage = Math.round(plan.page * plan.factor);
const pages = Math.floor(free / plan.page), hindiPages = Math.floor(free / hindiPage);
const hindiPrompt = plan.system + hindiPages * hindiPage, bill = Math.round((hindiPrompt * plan.questions * plan.price) / 1e6);
const n = (x: number) => x.toLocaleString("en-US");

export const KINDS: Record<Drill["kind"], { name: string; text: string }> = {
  bug: { name: "Find the bug", text: "Read code that an AI wrote and find the line that breaks it." },
  log: { name: "Read the log", text: "Follow one request and find where it went wrong first." },
  numbers: { name: "Do the numbers", text: "Work out storage and cost before you build." },
  choose: { name: "Pick and defend", text: "Choose between two good options and say why." },
  talk: { name: "60-second answer", text: "Explain one idea out loud, against a timer." },
  design: { name: "Mini design", text: "Sketch a whole system in ten minutes." },
};

/** The one idea that each drill builds on, so a reader can tell whether to open the lesson first. */
export const NEEDS: Record<string, string> = {
  "two-models": "An [[embedding|embedding model]] turns text into a vector. Search compares the vector of the query with the vector of each page.",
  "earbuds-log": "Search works with the [[query]] that it receives. Only its top [[chunk|chunks]] go into the [[prompt]].",
  "size-and-cost": "An [[embedding]] is a vector that stands for the meaning of a text. A [[token]] is a small piece of text, and you pay for each one.",
  "router-or-rrf": "Vector search matches meaning, and keyword search matches exact words such as error codes. [[rrf|RRF]] fuses two result lists by rank.",
  "explain-rag": "With [[rag|RAG]], you search your own text before the model answers.",
  "contracts": "An assistant cuts documents into [[chunk|chunks]], finds the chunks that fit a question, and sends them to a model.",
  "two-languages": "A model reads [[token|tokens]]. The same text can need more of them in another language. Prompt and answer share the [[context-window|context window]].",
  "which-model": "The [[validation-loss|validation loss]] is measured on text that training never uses. In [[overfitting]], a model gets better on its training text and worse on new text.",
  "leaky-check": "In [[rlvr|RLVR]], the model tries a task many times and code checks each try. A try that passes gets the [[reward]] and becomes more likely.",
  "examples-or-training": "[[few-shot|Few-shot prompting]] puts solved examples into the prompt. [[sft|Supervised fine-tuning]] trains the model on good conversations.",
  "first-word": "A model reads [[token|tokens]], and gives each possible next token a [[logit]]. The wait until the first token of an answer is the [[ttft|TTFT]].",
  "how-many-gpus": "The memory of a [[gpu|GPU]] holds the [[parameters|parameters]] once, and one [[kv-cache|KV cache]] for each chat that runs.",
  "sees-ahead": "In [[attention]], each token takes in other tokens. In a model that writes, the [[causal-mask|causal mask]] blocks all later ones.",
  "review-tags": "A [[prompt-template|prompt template]] can hold rules and solved [[few-shot|examples]]. The model reads both with each input.",
  "pickup-dates": "A [[json-schema|schema]] keeps the form of an answer. It does not say if a value is right.",
  "double-refund": "After a [[timeout]], you don’t know if the work was done. An [[idempotency-key|idempotency key]] names one action, and all its tries send it.",
  "product-categories": "The total cost of a model is the cost of its calls and of its wrong answers. A [[test-set|test set]] shows how often it is wrong.",
  "expense-receipts": "A [[multimodal|multimodal model]] can fill a [[json-schema|schema]] from a photo of a document. [[validation|Validation]] checks the values in code.",
  "why-not-retry": "Some errors pass with time and some never do. A [[deadline]] is one time limit for all tries and waits.",
};

export const DRILLS: Drill[] = [
  {
    id: "two-models", kind: "bug", title: "Search broke overnight", minutes: 4, lesson: "embed",
    intro: ["Yesterday someone shipped a small change. Today search returns random pages. There is no error in the logs."],
    ask: "Click a line that causes the problem.",
    lines: ["# index.py: ran once, in March", "for page in pages:", "    vector = embed(page.text, model=\"small-v1\")", "    db.save(page.id, page.text, vector)", "", "# search.py: changed yesterday", "def search(query):", "    vector = embed(query, model=\"small-v2\")", "    return db.nearest(vector, limit=3)"],
    bad: [2, 7],
    notes: { 1: "The loop is fine. It visits every page.", 3: "Saving is fine. Look at how the vector was made.", 6: "The function itself is fine. Look inside it.", 8: "Three results is a normal choice. Look at what goes into this call." },
    hint: "Compare the two calls to `embed`.",
    then: ["The pages use `small-v1` and the query uses `small-v2`. Each model draws its own map, so the distances mean nothing.", "To fix it, go back to v1 now. Then embed all pages with v2 next to the old ones, test, and switch both sides together.", "To stop it from coming back, save the model name with each vector and refuse to compare two different ones."],
  },
  {
    id: "earbuds-log", kind: "log", title: "The 30-day answer is back", minutes: 5, lesson: "chunk",
    intro: ["The assistant has the right help page, and it still told a customer 30 days for opened earbuds. This is the log of that request."],
    ask: "Click the line where it went wrong first.",
    lines: ["question   I opened the earbuds. How many days do I have to return them?", "rewrite    return policy days", "search     1  0.71  Refund policy, How long you have", "           2  0.66  Refund policy, How the money comes back", "           3  0.61  Cancel an order, After it ships", "           4  0.60  Refund policy, Opened items", "prompt     uses the top 3 results", "answer     You have 30 days to return them."],
    bad: [1],
    notes: { 0: "The customer’s question is clear. It names the earbuds, and it says they are open.", 2: "This result fits the text that search received. What query did search receive?", 3: "This result is weak, but search only did what it was asked.", 4: "This result is weak, but search only did what it was asked.", 5: "This is the right section, in place 4. Why is it so low?", 6: "This is part of the problem, because the right section is in place 4. But something earlier pushed it down.", 7: "The model answered from the text it got. The mistake happened before this." },
    hint: "Which important words disappear between one line and the next?",
    then: ["A step rewrote the question into a query, and dropped “opened” and “earbuds”. Search never knew about them, so the right section landed in place 4 and was left out.", "Fix the rewrite step first. You could also send four chunks, but that only hides this case.", "This is the habit to learn: read the log from the top, and stop at the first line that is wrong."],
  },
  {
    id: "size-and-cost", kind: "numbers", title: "Will it fit, and what does it cost?", minutes: 6, lesson: "embed",
    intro: ["A small calculation before you build can save a lot of money. You don’t need to be exact. You need to know which number decides."],
    parts: [
      { ask: "You have 1 million texts. Each has an embedding with 768 dimensions, and each dimension takes 4 bytes. How many GB is that?", unit: "GB", value: 3.07, tolerance: 0.15, hint: "Multiply the three numbers. One GB is about 1,000,000,000 bytes.", work: "1,000,000 × 768 × 4 = 3,072,000,000 bytes, about 3.1 GB", then: "That fits in the memory of one normal server. So one million vectors are not a reason to buy a special vector database. The index and the text need extra space." },
      { ask: "10,000 users ask 5 questions a day. Each prompt has 1,100 tokens. How many million tokens is that in 30 days?", unit: "million tokens", value: 1650, tolerance: 20, hint: "First count the questions in 30 days.", work: "10,000 × 5 × 30 = 1,500,000 questions. 1,500,000 × 1,100 = 1,650 million tokens", then: "At an example price of $1 per million tokens, reading alone costs $1,650 a month. Real prices differ, so look them up." },
      { ask: "You send 3 pages of 300 tokens and a system prompt of 200 tokens. If you send only 2 pages, by how many percent does the prompt get smaller?", unit: "%", value: 27, tolerance: 2, hint: "The prompt goes from 1,100 tokens to 800.", work: "300 ÷ 1,100 = 27%", then: "Fewer pages are cheaper and faster, but recall@2 is lower than recall@3. So check the test set before you save the money." },
    ],
  },
  {
    id: "router-or-rrf", kind: "choose", title: "Two ways to keep the codes", minutes: 6, lesson: "hybrid",
    intro: ["Both options find all 24 error codes. You must choose one for Deskly.", `On our test set, the rule finds ${router.hits} of ${router.n} and RRF finds ${joined.hits} of ${joined.n}. The gap comes from plain questions: ${plain.r.hits} against ${plain.j.hits} of ${plain.j.n}. With so few questions, a gap of ${plain.r.hits - plain.j.hits} can be luck.`],
    ask: "Which one do you ship, and why? Start with “because”.",
    options: [
      { name: "A rule", text: "If the question contains something like E-339, use keyword search. If not, use vector search.", points: ["It scores best on our test set, and it leaves plain questions as they were.", "It is simple, fast and easy to explain.", "The cost: it can fail on mixed questions, such as “E-339 and my money is gone”, and on codes written another way, such as “error 339”.", "We wrote the rule after we saw the test questions, so its score is too kind. I would test it on new questions."] },
      { name: "RRF", text: "Always run both searches and fuse the lists by rank.", points: ["It works for mixed questions and names, and for codes that are typed as on the page. There is no rule to maintain.", "It does not depend on what a code looks like.", "The cost: plain questions may get worse, because weak keyword results get an RRF score too. Our test is too small to be sure.", "I would test more plain questions first. A reranker is an option, but the two that we tried did not help both groups."] },
    ],
    closing: ["Both choices can be right. A strong answer names the cost of your own choice, and says what you would measure next."],
  },
  {
    id: "explain-rag", kind: "talk", title: "Explain RAG to a backend developer", minutes: 3, lesson: "rag", seconds: 60,
    intro: ["Say it out loud. A minute is about 130 words, so you have no time for a long start."],
    ask: "“I have never worked with AI models. What is RAG, and why does everyone use it?”",
    points: ["The problem: a model does not know our private or new information, and it hallucinates.", "The idea: retrieve from our own text first, and give the best pages to the model with the question.", "A comparison that fits the listener, such as “it is a search query before the model call”.", "One honest limit: if retrieval brings the wrong text, the answer is wrong."],
  },
  {
    id: "contracts", kind: "design", title: "Questions about 5,000 contracts", minutes: 10, lesson: "chunk", seconds: 600,
    intro: ["Draw boxes on paper or in any tool, and talk while you draw. Then compare your design part by part."],
    ask: "“Design an assistant that answers questions about our 5,000 PDF contracts. Not everyone may see every contract.”",
    parts: [
      { name: "Ask first", ask: "What do you ask before you design?", points: ["Who asks, and what are three real questions?", "How often do contracts change, and how fast must a new one appear?", "What happens if an answer is wrong? For contracts, that is serious."] },
      { name: "Get the text", ask: "How do the PDFs become chunks?", points: ["Extract the text and check it by eye. Scanned pages need OCR.", "Cut by clause, and put the contract name, clause number and date on each chunk, as metadata."] },
      { name: "Search", ask: "How do you find the right clause?", points: ["Use hybrid search, because people ask by meaning and by contract number.", "Check access rights inside the search query. If you filter after the search, private text may leak, or the user may get too few results."] },
      { name: "Answer", ask: "What does the user see?", points: ["A short answer with a link to the exact clause.", "“I can’t find this” when no clause supports an answer."] },
      { name: "Prove it", ask: "How do you know it works?", points: ["Take 30 to 50 real questions from the legal team, with the right clause marked.", "Measure search and answers separately, and also test that a user can’t reach a private contract."] },
      { name: "What breaks", ask: "What fails first?", points: ["Bad text from scanned PDFs, and tables that lose their rows.", "Two versions of the same contract. Search should prefer the valid one."] },
    ],
  },
  {
    id: "two-languages", kind: "numbers", title: "The same app in a second language", minutes: 5, lesson: "tokens",
    intro: [`Your assistant puts whole help pages into the prompt. The context window has ${n(plan.window)} tokens, for the prompt and the answer together. The system prompt takes ${plan.system}, and you leave ${n(plan.answer)} for the answer.`],
    parts: [
      { ask: `An English help page has about ${plan.page} tokens. How many whole pages fit?`, unit: "pages", value: pages, tolerance: 0, hint: "First take the system prompt and the answer off.", work: `${n(plan.window)} − ${plan.system} − ${n(plan.answer)} = ${n(free)}. ${n(free)} ÷ ${plan.page} = ${(free / plan.page).toFixed(1)}, so ${pages} whole pages`, then: "The answer needs room too. If you fill the window with pages, the answer has no place, or it stops in the middle." },
      { ask: `Now the same app opens for Hindi. In our test, one tokenizer needed ${plan.factor} times as many tokens for a page in Hindi. How many whole Hindi pages fit?`, unit: "pages", value: hindiPages, tolerance: 0, hint: `One page now has ${plan.page} × ${plan.factor} tokens.`, work: `${plan.page} × ${plan.factor} = ${n(hindiPage)}. ${n(free)} ÷ ${n(hindiPage)} = ${(free / hindiPage).toFixed(1)}, so ${hindiPages} whole pages`, then: `A search that sends its top ${pages} pages works in English and is too long in Hindi. So give the search a limit in tokens, and not in pages.` },
      { ask: `Each prompt holds the system prompt and ${hindiPages} Hindi pages. You expect ${n(plan.questions)} questions a month, and 1 million tokens cost 2 euros. What do the prompts cost a month?`, unit: "euros", value: bill, tolerance: 5, hint: `One prompt has ${plan.system} + ${hindiPages} × ${n(hindiPage)} tokens.`, work: `${n(hindiPrompt)} × ${n(plan.questions)} = ${Math.round((hindiPrompt * plan.questions) / 1e6)} million tokens. ${Math.round((hindiPrompt * plan.questions) / 1e6)} × 2 = ${bill} euros`, then: "The answers cost extra. The factor for Hindi depends on the tokenizer, so count real pages with the one of your model before you promise a price." },
    ],
  },
  {
    id: "sees-ahead", kind: "bug", title: "Almost perfect in training", minutes: 4, lesson: "inside",
    intro: ["An AI tool wrote this attention for a small model that learns to guess the next token. In training, nearly every guess is right. When the model writes a text by itself, it writes nonsense."],
    ask: "Click the line that causes the problem.",
    lines: ["# attention.py: the weights that one token gives", "def attention_weights(query, keys, place):", "    scores = []", "    for i, key in enumerate(keys):", "        score = dot(query, key) / sqrt(len(key))", "        if i > place + 1:", "            score = -infinity", "        scores.append(score)", "    return softmax(scores)"],
    bad: [5],
    notes: { 1: "The function gets what it needs: one query, all keys, and the place of the token that looks.", 2: "An empty list for the scores is right.", 3: "It goes through all keys, also the later ones. That is fine when the later ones are blocked. Are they?", 4: "This is the right score: the dot product, divided by the square root of the size.", 6: "Minus infinity is right. Softmax turns it into a weight of 0. Which tokens get it?", 7: "Each token needs a score, also a blocked one.", 8: "Softmax makes weights that add up to 100%. It can only work with the scores that it gets." },
    hint: "Say the token at place 3 looks. Which places does the `if` block, and which is the first one that it leaves open?",
    then: ["With `place + 1`, each token also sees the one right after it. In training, that is the token that the model must guess, so it copies it. When it writes, there is no next token to copy.", "The line should be `if i > place:`. A token may see itself and all before it.", "A result that is too good is a reason to look for a leak. A test shows this one: change the last token of a text, and check that the results for all tokens before it stay the same."],
  },
  {
    id: "which-model", kind: "log", title: "The lowest number in the log", minutes: 4, lesson: "training",
    intro: ["Your team trained a small model further on 2,000 old support chats. The new version sometimes repeats a sentence from an old chat, and new customers get worse answers than from the version of last week. This is the log of the training."],
    ask: "Click the first line that shows overfitting.",
    lines: ["data       2,000 chats: 1,800 to train, 200 kept aside", "epoch 1    training loss 1.92, validation loss 1.98", "epoch 2    training loss 1.61, validation loss 1.79", "epoch 3    training loss 1.38, validation loss 1.74", "epoch 4    training loss 1.12, validation loss 1.83", "epoch 5    training loss 0.87, validation loss 2.01", "epoch 6    training loss 0.65, validation loss 2.26", "saved      the model of epoch 6, lowest training loss"],
    bad: [4],
    notes: { 0: "Keeping 200 chats aside is right. Only they show how the model does on new chats.", 1: "Both losses are still high. The model has only seen the chats once.", 2: "Both losses fall. What the model learns here also helps on new chats.", 3: "The gap between the two losses grows, but the validation loss still falls. So the model still gets better on new chats.", 5: "This is overfitting too, but it did not start here. Look at the line before.", 6: "Here it is easy to see. But when did it start?", 7: "This is the wrong choice, and it is why customers got this model. But the log shows the problem earlier." },
    hint: "Read only the validation loss, from the top to the bottom. Where does it turn?",
    then: ["In epoch 4, the training loss still falls and the validation loss rises for the first time, from 1.74 to 1.83. From there on, what it learns fits these chats, and no longer helps with new ones.", "So keep the model of epoch 3, and not the last one. The training loss can’t choose for you, because it falls in every epoch. If you saved only the last model, train again and save one after each epoch.", "One small rise can also be luck. That is why many teams go on for one or two more epochs, and then take the one with the lowest validation loss."],
  },
  {
    id: "leaky-check", kind: "bug", title: "The reward rises, the replies get worse", minutes: 4, lesson: "post",
    intro: ["You train your support model to say in how many days an order arrives. Code checks each try, and the mean reward rises from 0.3 to 0.97. Then you read a reply: “It takes 2, 3, 4, 5, 6 or 7 days.” An AI tool wrote this check."],
    ask: "Click the line that lets this reply pass.",
    lines: ["# reward.py: 1 for a right reply, 0 for a wrong one", "def reward(reply, days):", "    numbers = re.findall(r\"\\d+\", reply)", "    if not numbers:", "        return 0", "    if str(days) in numbers:", "        return 1", "    return 0"],
    bad: [5],
    notes: { 1: "It gets the reply and the right number of days. That is enough for this check.", 2: "This makes a list of all numbers in the reply. The list shows that there are six. What does the code do with it?", 3: "This stops a reply with no digits. It is too strict for “five days”, but it lets no wrong reply pass.", 4: "No digits, no reward. So this line does not let the reply pass.", 6: "The reward itself is fine. Which replies get to this line?", 7: "All other replies get nothing. That is right." },
    hint: "Say the right number is 5. Go through the code with “5 days”, and then with the reply that you read.",
    then: ["`in` only asks whether the right number is somewhere in the list. A reply that names many numbers passes for many orders, so training makes such replies more likely. This is reward hacking.", "Ask the model to end with one line such as “Answer: 5 days”. Give the reward only when there is exactly one such line, it holds exactly one number, and this number is right.", "Before you train, try to cheat your own check: with no reply, with all numbers, with the question repeated. During training, read some of the tries that pass. A rising reward alone does not show better replies."],
  },
  {
    id: "examples-or-training", kind: "choose", title: "Show it in the prompt, or train it?", minutes: 6, lesson: "post",
    intro: ["Your support assistant runs an open instruct model on your own server. Its answers are right. But 4 of 10 replies are not in the form that your team wants: two short sentences, and then the ticket number.", "Clear rules in the prompt did not repair it. You have 3,000 old replies that people wrote, and nobody has checked them."],
    ask: "What do you try first, and why? Start with “because”.",
    options: [
      { name: "Examples in the prompt", text: "Put three solved examples in the right form before each question.", points: ["You can test it today, and change an example in a minute.", "The model stays as it is. When a newer one comes out, you only test the prompt again.", "The cost: each call carries the examples, although prompt caching can make them cheaper. The model also copies what you did not want to show, such as the length of the examples.", "I would count the wrong forms on the same 100 questions, before and after."] },
      { name: "Fine-tuning", text: "Train the model on good replies, so that it learns the form.", points: ["A form is a behaviour, and training can teach a behaviour. Then the calls need no examples.", "3,000 replies are a start, but I would check them first. The model learns the bad ones too.", "The cost: the training itself, and the same work again for the next model.", "After it, I would test everything that worked before, also what the model must refuse."] },
    ],
    closing: ["Examples are the faster test, so they often come first. A strong answer names the number that would make you change to training.", "Look at the task too. Code can add the ticket number after the reply, and then no model has to learn it."],
  },
  {
    id: "first-word", kind: "talk", title: "From a question to the first word", minutes: 3, lesson: "running", seconds: 60,
    intro: ["Say it out loud. A minute is about 130 words, so take one short question and follow it through the model."],
    ask: "“I send a question to a language model. What happens until the first word of the answer appears?”",
    points: ["Into tokens: the chat template joins the messages into one text, and each token of it gets an ID.", "Through the layers: each ID picks a vector. In each layer, attention takes in the tokens before it, and a feed-forward network works on the result.", "Out comes a token: the last vector gives each possible next token a logit, softmax turns the logits into probabilities, and one token is picked. The tokenizer turns its ID back into text.", "Why you wait: the whole prompt goes through the layers first. This is prefill, so a longer prompt means a longer wait.", "A good last sentence: then the same goes on, one pass for each token, and the KV cache saves the work that is already done."],
  },
  {
    id: "how-many-gpus", kind: "numbers", title: "How many GPUs do you order?", minutes: 6, lesson: "running",
    intro: ["Your company wants to run its own model. It has 13 billion parameters, in an 8-bit file of 13 GB. Each GPU has 48 GB, and you keep 3 GB free. At a busy hour, 60 chats must run at once, each with up to 8,000 tokens."],
    parts: [
      { ask: "One token adds 0.16 MB to the KV cache. How many GB does one chat of 8,000 tokens need?", unit: "GB", value: 1.28, tolerance: 0.03, hint: "Multiply, and take 1 GB as 1,000 MB.", work: "8,000 × 0.16 = 1,280 MB, so 1.28 GB", then: "Plan with the longest chat that you allow. With the mean length, the memory is full at the busy hour." },
      { ask: "Each GPU loads the whole model. How many whole chats fit on one GPU?", unit: "chats", value: 25, tolerance: 0, hint: "Take the file and the free part off the 48 GB first.", work: "48 − 13 − 3 = 32 GB. 32 ÷ 1.28 = 25 chats", then: "The chats need more than twice as much memory as the model. So the KV cache decides here, and not the parameters." },
      { ask: "How many such GPUs do you need for 60 chats at once?", unit: "GPUs", value: 3, tolerance: 0, hint: "You can’t order a part of a GPU.", work: "60 ÷ 25 = 2.4, so 3 GPUs", then: "This only says that the memory is enough. Measure on one GPU how fast each of 25 chats writes, before you order three." },
      { ask: "A teammate says: “With the 4-bit file of 7 GB, two GPUs are enough.” How many do you need with that file?", unit: "GPUs", value: 3, tolerance: 0, hint: "How many whole chats fit on one GPU now?", work: "48 − 7 − 3 = 38 GB. 38 ÷ 1.28 = 29.7, so 29 chats. 60 ÷ 29 = 2.1, so still 3 GPUs", then: "The smaller file saves no GPU here, and its answers may be worse. A limit of 6,000 tokens for each chat does: 0.96 GB for a chat, 33 chats on one GPU with the 8-bit file, and 66 on two." },
    ],
  },
  {
    id: "review-tags", kind: "bug", title: "Good product, wrong tag", minutes: 4, lesson: "prompts",
    intro: ["Say Deskly shows a tag on each product review: good, bad or mixed. An AI tool wrote this prompt for it.", "“Solid desk. The box was torn.” “Soft chair, but a rude courier.” “Nice lamp. It came a week late.” All three got mixed, and all three should be good."],
    ask: "Click the line that causes the wrong tags.", wrap: true,
    lines: ["Tag this product review: good, bad or mixed.", "The tag is about the product, not the delivery.", "Use mixed when it has a good and a bad side.", "A product that broke is bad, even if praised.", "Answer with the tag and nothing else.", "", "Examples:", "\"Bright lamp, and it looks great.\" → good", "\"Nice colour, but the seat is hard.\" → mixed", "\"Great shelf. The parcel came late.\" → mixed", "\"Nice stand. It broke in a week.\" → bad", "\"Wobbly legs. The courier was kind.\" → bad", "", "Review: {review}"],
    bad: [9],
    notes: {
      0: "The task names the three tags. Each wrong answer is one of them, so the model read this line.",
      1: "This line says what Deskly wants, and the three answers break it. Which line shows the model something else?",
      2: "“It” is the product, so this is about two sides of the product. A torn box is not a side of the desk.",
      3: "This is about a product that broke. None of the three reviews says that something broke.",
      4: "Each answer was a single tag, so the form is right. The problem is which tag.",
      6: "This is only the heading. Read the examples under it, one by one.",
      7: "It praises the lamp and nothing else, so good is right.",
      8: "The colour and the seat are both the product. So mixed is right.",
      10: "The stand broke, so bad is right, even with the praise. That is what line 4 says.",
      11: "This one names the courier too, and it tags only the product. So it follows line 2.",
      13: "This is the gap for the review. Each review goes in here, also those that get the right tag.",
    },
    hint: "Tag each example yourself, with only the rules. Do you get the same tags?",
    then: ["Line 2 says that the delivery does not count. The example on line 10 counts it: a great shelf and a late parcel give mixed.", "A rule and an example disagree, and the model can follow the example. So give that example the tag good. Then run your test reviews again.", "To notice this next time, tag each example by the rules alone before you ship. Keep reviews about the delivery in the [[test-set|test set]], each with its right tag."],
  },
  {
    id: "pickup-dates", kind: "log", title: "Every row passed", minutes: 4, lesson: "json",
    intro: ["Say customers ask Deskly to collect returns. A model turns each message into a row with a date and a quantity.", "All rows passed the check of the form. Still, one pickup is booked for the wrong day."],
    ask: "Click the line where it went wrong first.",
    lines: ["job        3 messages of Monday, 9 March 2026", "system     Today is 2026-03-02. Give date and quantity.", "message 1  Please collect the desk on 12 March.", "row 1      {\"date\": \"2026-03-12\", \"quantity\": 1}", "message 2  Can you get both chairs on Friday?", "row 2      {\"date\": \"2026-03-06\", \"quantity\": 2}", "message 3  Take the lamp and the shelf on 16 March.", "row 3      {\"date\": \"2026-03-16\", \"quantity\": 2}", "check      3 of 3 rows have the right form"],
    bad: [1],
    notes: {
      0: "This is the day of the run, and of all three messages. Keep it in mind while you read down.",
      2: "The message is clear: one desk, on 12 March.",
      3: "12 March is after the day of the run, and one desk is a quantity of 1. This row is right.",
      4: "“Friday” is a normal way to name a day. With today’s date, anyone can work it out. Which date did the model get?",
      5: "Here you can see it: 6 March was over before the run. But the model counted to Friday from the date that it got. Look higher.",
      6: "Two things and a full date. Nothing here is hard to read.",
      7: "Both values agree with message 3.",
      8: "The check is right: each row has a date and a whole number. A check of the form can’t know that a day is over.",
    },
    hint: "“Friday” has no date in it. From which day did the model count?",
    then: ["The [[system-prompt|system prompt]] says that today is 2 March, but it was 9 March. So the model gave the Friday after 2 March. The form was right, and the day was a week too early.", "This can happen when a program builds its prompt once, at its start, and keeps it. To repair it, put today’s date into the prompt at each call.", "To notice it next time, check the values in code, with your own clock: a pickup can’t be before today. That check misses a wrong day in the future, so show the customer the date before you book."],
  },
  {
    id: "double-refund", kind: "bug", title: "Paid back twice", minutes: 5, lesson: "fail",
    intro: ["Say Deskly’s job queue runs this code for each return. An AI tool wrote it, with a loop of tries and a key.", "One customer got the money twice. The log shows a timeout between the two payments."],
    ask: "Click a line that causes the second payment.",
    lines: ["# refund.py: a job queue runs this", "def pay_back(job):", "    for tried in range(3):", "        key = db.load_key(job.id) or str(uuid4())", "        try:", "            payments.refund(job, key)", "            db.save_key(job.id, key)", "            return \"paid\"", "        except TimeoutError:", "            time.sleep(2 ** tried + random())", "    return \"not known\""],
    bad: [3, 6],
    notes: {
      0: "This is a comment. It says who calls the code, but it does not run.",
      1: "One function for one return is fine, and `job.id` names this return.",
      2: "Three tries are a fair limit, as a timeout can pass. Look at what each try sends.",
      4: "`try` only catches the error. It does not change what is sent.",
      5: "This line pays, and it sends a key, as it should. Which key does it send on the second try?",
      7: "This runs only when the service answered, and it ends the loop. A success is not sent again.",
      8: "After a timeout you may try again, when each try sends the same key.",
      9: "The wait doubles and has a random part. That is right, but no wait says if the first try paid.",
      10: "After three timeouts, your code does not know if money moved. So “not known” is the honest answer.",
    },
    hint: "Say the service pays, and its answer gets lost. Which lines run next, and which key goes out?",
    then: ["Line 7 saves the key only after an answer. After a timeout nothing is saved, so line 4 makes a new key. For the service that is a new refund, and it pays again.", "To repair it, make the key and save it before the first try. Then each try, and each new run of the job, sends the same key.", "Two programs may run one job at once. So save the key in a step that only one can win, such as with a unique column.", "To notice it next time, test with a pretend service that pays and then does not answer. Count the payments: there must be one."],
  },
  {
    id: "why-not-retry", kind: "talk", title: "Why not try until it works?", minutes: 3, lesson: "fail", seconds: 60,
    intro: ["Say it out loud, to a product manager who does not read code. A minute is about 130 words."],
    ask: "“Calls to the model fail now and then. Why doesn’t the app just keep trying until it works?”",
    points: ["Some calls can never work: a wrong key, a request that is too long, or money that is used up. That is like a wrong phone number.", "Trying again at once can make it worse. The provider is busy or limits us. So the app waits longer before each try ([[exponential-backoff|exponential backoff]]), with a random part ([[jitter]]).", "The customer is waiting. So all tries share one time limit, the [[deadline]]. Then comes a [[fallback]]: a help page or a person, and an honest message.", "No answer does not mean that nothing happened. A refund may be paid already. So all its tries send the same [[idempotency-key|idempotency key]], and the money moves once.", "A good last sentence asks for a decision: “How long may a customer wait, and what do we show after that?”"],
  },
  {
    id: "product-categories", kind: "numbers", title: "Which model for the product list?", minutes: 6, lesson: "choose",
    intro: ["Say Deskly must give each of 30,000 product listings a category. You ran two models on a [[test-set|test set]] of 200 listings with the right category.", "The small model gets 14 of the 200 wrong, and the large one 5. For all 30,000 listings, the calls cost 9 euros with the small one and 90 with the large one."],
    parts: [
      { ask: "A person fixes each wrong category by hand, in 1 minute. An hour of that work costs 24 euros. What does one mistake cost?", unit: "euros", value: 0.4, tolerance: 0.001, hint: "An hour has 60 minutes.", work: "24 ÷ 60 = 0.40 euros", then: "Without this price, you can’t weigh a wrong answer against a call. A rough price from the time that a repair takes is enough." },
      { ask: "The small model gets 14 of 200 wrong, and its calls cost 9 euros. At 0.40 euros a mistake, what does it cost in all for 30,000 listings?", unit: "euros", value: 849, tolerance: 1, hint: "First find how many of the 30,000 are likely wrong.", work: "14 of 200 is 7 in 100, so 2,100 wrong. 9 + 2,100 × 0.40 = 849 euros", then: "The calls are only 9 of the 849 euros. The mistakes are almost the whole cost." },
      { ask: "The large model gets 5 of 200 wrong, and its calls cost 90 euros. At 0.40 euros a mistake, what does it cost in all?", unit: "euros", value: 390, tolerance: 1, hint: "Make the same sum as for the small model, with its own two numbers.", work: "5 of 200 is 2.5 in 100, so 750 wrong. 90 + 750 × 0.40 = 390 euros", then: "Its calls cost ten times as much, and in all it costs less than half. A choice by the price of the calls would cost 459 euros more." },
      { ask: "The calls cost 9 and 90 euros, with about 2,100 and 750 wrong listings. At which price of one mistake do both models cost the same in all?", unit: "cents", value: 6, tolerance: 0, hint: "The large model costs more to call. How many mistakes does it save for that money?", work: "90 − 9 = 81 euros more, for 2,100 − 750 = 1,350 fewer mistakes. 81 ÷ 1,350 = 0.06 euros, so 6 cents", then: "Above 6 cents a mistake, take the large model, and below it the small one. Say a category only feeds a rough report, and a wrong one costs 1 cent. Then the small one costs 30 euros in all, and the large one 97.50." },
    ],
  },
  {
    id: "expense-receipts", kind: "design", title: "4,000 receipts a month", minutes: 10, lesson: "fields", seconds: 600,
    intro: ["Draw boxes on paper or in any tool, and talk while you draw. Then compare your design part by part."],
    ask: "“Our staff send in about 4,000 receipts a month, as photos or PDFs. Turn each one into a row that we can pay back. Tell us which rows are wrong.”",
    parts: [
      { name: "Ask first", ask: "What do you ask before you design?", points: ["Which values does a row need: only the total and date, or also each item?", "What does a wrong row cost, and who finds it today?", "What do you already know about a receipt, such as card payments and trips?"] },
      { name: "Read", ask: "How does a photo become a row?", points: ["Give the picture to a multimodal model, or take out the text first with OCR. Try both.", "A schema names each field. The instructions say to copy each value as printed."] },
      { name: "A value that is not there", ask: "A receipt shows no date. What happens?", points: ["The model may write null. Expect that it often takes a look-alike, such as a “return by” date.", "Give the look-alike its own field. When both fields hold the same day, code can see it.", "Your own data may hold the value, such as the day of the card payment. Mark where it came from."] },
      { name: "Check the receipt", ask: "Which checks need only the receipt?", points: ["First put each value into one form, with money in whole cents.", "The items, tax and tip give the total. A discount needs a field too.", "A sum can’t see a wrong shop or a wrong date."] },
      { name: "Check your own data", ask: "What do you know that the model does not?", points: ["Is there a card payment by this person, with this total, near this day? Cash leaves none.", "Was this receipt paid before?", "Build these checks before a second read by a model. They need no model call, and can catch what both reads get wrong."] },
      { name: "Human review", ask: "Which receipts go to a person, and what does the person see?", points: ["A receipt goes to a person when a check fails or a needed value is null.", "Show the photo first, then the model’s value. People tend to accept what a machine fills in.", "A person also checks a random sample of the accepted ones. None wrong in 100 still allows up to about 3 in 100."] },
      { name: "Prove it", ask: "How do you know which rows are wrong, and how many?", points: ["A test set of real receipts with each value typed by a person, bad photos among them.", "Count the receipts with every value right, not the right values.", "Fix your checks before you try them on new receipts. Checks made from old mistakes may fit only those.", "For each new check, count the wrong and the right rows that it stops. Compare with as many picked by chance."] },
    ],
  },
];
export const drillOf = (id: string) => DRILLS.find((d) => d.id === id);
