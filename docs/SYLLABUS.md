# The syllabus

Seven chapters, 46 main lessons and one optional one. At the end, the reader can explain how each part of an AI app works and why it exists, build a small version of it, notice when it fails, and choose between options. Reading and small builds are not enough for that, so two projects on the reader’s own machine belong to the course.

The Interview section trains the AI, design and project rounds for a junior or mid-level applied AI job. The site does not train live coding, and it says so.

Each main lesson has one interview question, a strong answer with four parts, nine cases and a follow-up round. `docs/TEACHING.md` says how they work. The follow-up column names the three questions that an interviewer asks next.

A line here is a plan, not a source. Collect the sources first, and change the line when they say something else.

## 1. Search and RAG (`search`)
Find the right page and give it to the model.

Proof: improve a search, add a reranker, and report the numbers.

| Id | Title and plain line | Interview question | The idea that the pictures carry | Follow-up round |
|---|---|---|---|---|
| `model` | **How LLMs work**<br>It writes one likely word at a time | What does a language model do when it writes an answer, and why can the same question get two different answers? | It writes one likely word at a time. | How does a chat remember? Is temperature 0 correct? The context window is twice as large now, so what gets better? |
| `rag` | **RAG basics**<br>Why assistants make things up, and how your pages help | Our assistant gives wrong answers about our own documents. Why does this happen, and how would you fix it? | Put the right page into the prompt, and the answer changes. | When not RAG? Why not fine-tune? Why not send all pages? |
| `embed` | **Embeddings and vector search**<br>Find text with a similar meaning | How does vector search find a page that shares no words with the question? | Near means similar. | Where do the numbers live? How do you change the embedding model without a break? Two good pages have a low score, so is the search bad? |
| `docs` | **Document parsing**<br>Turn PDFs, tables and scans into text that search can use | Your assistant answers well from your help pages, and badly from your PDF files. Why, and what do you do? | The search finds the row, and the text in it still misleads the model. | It read 500 files with no error: how do you know it worked? The right row is in the prompt and the number is wrong: why? A serial number on a scan is not found: what now? |
| `chunk` | **Chunking**<br>Cut pages into pieces that search can find | How do you chunk documents for search, and how do you choose the chunk size? | One chunk holds one idea and keeps its title. | A 40-page PDF with tables? What is overlap for? A small chunk is found, but the model needs the text around it: what do you send? |
| `hybrid` | **Hybrid search and reranking**<br>Find error codes and exact words too | Users say the assistant can’t find error codes, but the pages exist. Why, and what do you do? | Two searches, fused by rank. | Why not add the scores? What does a reranker do, and what does it cost? Your test has 14 plain questions and 3 got worse: is that real? |
| `measure` | **Measuring search quality**<br>Prove that a change made search better | How do you know that your new search is better than the old one? | Same questions, before and after, group by group. | Recall is high and users are unhappy, why? Can a model write the test questions? How many questions are enough? |
| `grounded` | **Grounded answers**<br>Right page, wrong answer: find what broke | The right page was in the prompt, and the answer is still wrong. What do you do? | Three places can break: the search, the prompt, the answer. Check them in this order. | You send 20 chunks and not 3, so what gets better and what gets worse? It says “I don’t know” too often: how do you see it? How do you show a source that a user can trust? |
| `chat` | **Query rewriting**<br>Turn a chat message into a full search question | Our assistant answers a first question well, but follow-up questions get wrong pages. Why, and what do you do? | A model writes a standalone question before the search. | Why not send the whole chat? Which log do you read when a follow-up fails? Do you rewrite every message? |
| `scale` | **Vector indexes and access control**<br>Search millions of pages, and show only the allowed ones | We go from 40 pages to 10 million, and each customer may see only their own. What changes in the search? | An index skips most pages, and the filter for rights is part of the search. | The index is fast but misses pages: how do you notice? Filter before or after the search? A page was deleted an hour ago and is still quoted: why? |

## 2. LLM internals (`internals`)
What happens inside a model when it reads, learns and writes.

Proof: a tiny language model, trained on the help pages. This chapter comes after search, because attention compares lists of numbers in the same way as `embed`.

| Id | Title and plain line | Interview question | The idea that the pictures carry | Follow-up round |
|---|---|---|---|---|
| `tokens` | **Tokens and tokenization**<br>How text is cut into the units that a model reads | Why do models read tokens and not words, and where do you notice it in an app? | Join the most common pair of signs, again and again. Common words stay whole, and rare ones fall into parts. | Why can a model count letters badly? The same text costs more in another language: why? You count words to plan the cost: what goes wrong? |
| `inside` | **Attention and transformers**<br>How each word takes in the words before it | What is attention, and why did it change what language models can do? | The same word looks at its neighbours, and its numbers change. | Why several heads? How does the model know the order of the words? Why does a longer prompt take more work? |
| `training` | **How LLMs are trained**<br>How a model learns from plain text | How does a language model learn from plain text, and how do you know that it did not only learn the text by heart? | Guess the next token, take the loss, change the parameters a little, and repeat. Check on text that was kept aside. | What does the model know about last week? The training loss falls, so is all well? Why not count which words follow each other? |
| `post` | **Post-training**<br>From a model that continues a text to an assistant that answers | How does a program that guesses the next word become a helpful assistant? | The same training loop, now on good conversations. Then the better of two answers, and the tries that pass a check, become more likely. | Why does it agree with a wrong user? When do you train a model yourself? The model passes all tests, and the code is wrong: how? |
| `running` | **Inference and the KV cache**<br>What a model computes and stores while it answers | Why does the first word of an answer take longer than the next one, and what fills the memory? | Read the prompt once, keep the results, and add one word at a time. | How much memory does a model with 7 billion numbers need? What do you lose with smaller numbers? Twenty users ask at once: what happens? |

## 3. LLM APIs and prompting (`basics`)
Write good prompts, and handle a call that fails.

Proof: repair a broken function that calls a model.

| Id | Title and plain line | Interview question | The idea that the pictures carry | Follow-up round |
|---|---|---|---|---|
| `call` | **LLM API calls**<br>What you send to a model, what comes back, and what it costs | You add a model to an app through its API. What do you send, what comes back, and what do you check before a user sees it? | A request goes out, a reply comes back. The reply says why it stopped, and what it used. | The answer stops in the middle of a sentence: why? The tenth message of a chat costs more than the first: why? Why not call the model from the page in the browser? |
| `prompts` | **Prompt engineering**<br>Write prompts that work for thousands of inputs | How do you write a prompt that still works for 1,000 different inputs? | Task, rules, examples and data have their own places. Each change runs against the same inputs. | Rule or example, which first? The prompt has 60 rules now, so what do you do? Write a prompt for this messy case. |
| `json` | **Structured output**<br>Get JSON that your code can trust | Your model must return JSON, but sometimes it breaks your app. What do you do? | The form can be guaranteed. The values can’t. | The JSON is valid and the price is wrong: what now? The answer stopped in the middle: why? A new field is needed: what breaks? |
| `fail` | **Errors, retries and fallbacks**<br>What your app does when a call fails | The model API times out in the middle of a request. What does your app do? | Some errors get better when you wait, and some never do. | How do you retry without doing the action twice? Everyone retries at the same second: what happens? When do you change to another model? |
| `think` | **Reasoning models**<br>When it helps to let a model think first | When do you use a model that thinks before it answers, and when not? | More steps before the answer help with hard questions, and cost time and money. | Can you trust the thoughts that it shows? It thinks for a minute about an easy question: what do you do? How do you test if it is worth the price? |
| `choose` | **Model choice**<br>Pick a model with your own test | How do you choose which model to use for a new task in your app? | Start with your test set, not with a leaderboard. | A small model is right 92% of the time and costs a tenth: do you take it? How do you send easy and hard questions to different models? The provider retires your model: what do you do? |
| `fields` | **Document extraction**<br>Turn files into rows, and find the doubtful ones | How do you turn 10,000 invoices into rows, and know which ones are wrong? | Read, extract, check, and send the doubtful ones to a person. | The scan is bad: what now? A field is missing on the page: what does the model write? How many do people have to check? |
| `tune` | **Fine-tuning and LoRA**<br>Teach a small model one job, and see what it loses | You decided to fine-tune. What do you prepare, and how do you check the result? | Small tables next to the large ones learn, and the large ones stay. | It gets more right in total and costs less: do you ship it? One rare group misses its limit: what do you do? A better base model comes out: what now? |

## 4. Evaluation (evals) (`evals`)
Find out if the answers are good, and if they stay good.

Proof: write rules, label 127 replies, and report how many bad ones a judge catches and how many good ones it passes.

| Id | Title and plain line | Interview question | The idea that the pictures carry | Follow-up round |
|---|---|---|---|---|
| `testset` | **Error analysis and test sets**<br>Find out how your app fails, and turn that into tests | You have an AI feature and no tests. How do you build the first test set? | Read real answers, name each failure, count the names, and test what is frequent or does harm. | You have no users yet: where do the inputs come from? Who decides what is right, when two people differ? When is the set old? |
| `checks` | **Choosing a grader**<br>Test text that has no single right answer | Your feature writes free text, so there is no single right answer. How do you test it? | Ask small questions with pass or fail, and take the cheapest grader that can see the failure. | Why pass or fail, and not 1 to 5? The reply is close to the reference answer: is it right? A check fails good replies: do you repair the check or the prompt? |
| `judge` | **LLM as a judge**<br>Let one model grade another, and check the grades | You use one model to grade the answers of another. Why should anyone trust that grade? | A judge is a test too, so count the bad replies that it catches and the good ones that it passes. | You tested the judge on graded replies: which number do you show your team? It passes all good replies and catches 47% of the bad ones: is it of any use? It passes both limits: do you trust it on live replies? |
| `release` | **Evals in CI**<br>Decide if a change ships, before your users see it | You change the prompt, and the score falls from 90% to 86%. Do you ship it? | A gate has three ways out: ship, stop, and can’t tell. Each has a next step. | How many cases show a fall of 4 points? Which cases may never fail? The gate is red, and a second run is green: do you ship? |
| `live` | **Monitoring quality in production**<br>Notice when real answers get worse | The feature is live. How do you notice that the answers get worse? | Grade a random sample, follow it over time, and find out what moved. | Only 1% of users click thumbs down: what is that worth? The tests pass and complaints go up: what changed? Your alarm rings every week for nothing: what do you change? |
| `abtest` | **A/B tests**<br>Find out if a new version really helps your users | Your new prompt wins on the test set. How do you find out if it helps real users? | Two groups at the same time, chosen by chance, one main number, and a size that is fixed before the start. | You have 300 users: what do you do? It wins on day 3: do you stop? The test set says better and the A/B test says worse: which one do you believe? |

## 5. Agents (`agents`)
Let a model use tools, inside safe limits.

Proof: build a support agent with limits, and write the tests that check the shop after each run.

| Id | Title and plain line | Interview question | The idea that the pictures carry | Follow-up round |
|---|---|---|---|---|
| `tools` | **Tool calling**<br>How a model asks your code to do something | How does a model use a tool in your app, and who really runs it? | The model writes a request. Your code checks it, runs it and sends the result back. | It picks the wrong tool: what do you change? You have 60 tools now: what goes wrong? A tool returns an error: what does the model get? |
| `agent` | **Agent loops and limits**<br>Why an agent gets stuck, and how to stop it | Your agent calls the same tool again and again. How do you find out why, and how do you stop it? | Each step needs a new fact. When none comes, a limit in code ends the run. | Which limits do you set? The limit is reached: what does the user see? How do you tell a slow run from a stuck one? |
| `agentic` | **Agentic search**<br>Let the model search again with what it found | Your RAG app searches once and answers. When do you let the model search several times instead? | The first page names the second one. | When is one fixed search better? The agent reads one page and answers wrong: how do you notice? It searches eight times for one answer: what do you change? |
| `context` | **Context engineering**<br>Choose what the model reads at each step | Your agent is at step 30, and its context is full of old tool results. What do you keep, and what do you drop? | A summary makes room, and something is always lost. | The summary lost the order number: how do you stop that? A longer window came out: do you still need this? After a cleanup the agent refunds twice: what went wrong? |
| `workflow` | **Workflows and multi-agent systems**<br>When to write the steps down yourself | When is an agent the wrong solution, and what do you build instead? | A rule that you can write down goes into code. So do the steps, when you know them. | When do you need several agents? Two agents change the same file: what happens? Do you use a framework, and why? |
| `inject` | **Prompt injection**<br>When a text gives your agent orders | Your agent reads support emails, and it can send email. An email asks it to forward the customer list. What protects you? | Text from outside can carry orders, so code takes the power away. | Is a rule in the prompt enough? A planted note reached the memory: what now? How do you test this? |
| `approve` | **Limits and approvals**<br>Limits before an agent sends money or deletes data | What do you put in place before an agent may send money or delete data? | Your own list of refunds stops a repeat, a sum stops many small ones, and a person of the shop says yes to one exact request. | People click “yes” to everything: what now? The agent stops in the middle: how do you go on? Your support agent pays refunds: whose rights does it have? |
| `mcp` | **MCP**<br>One standard way to connect tools | What is MCP, and when would you use it instead of your own tool code? | One plug for many apps. | What does it not solve? Do you trust a server that someone else wrote? How does a user log in? |
| `agenttest` | **Testing agents**<br>Look into the shop first, then ask if the customer reads the truth | How do you test an agent that takes a different path each time? | Grade the outcome, the words and the path, and count the tasks that are right each time. | It is right 80% of the time on this task, so how often is it right five times in a row? How do you test a tool that sends email? It got the right result in the wrong way: does it pass? |

## 6. LLMs in production (`run`)
Find mistakes, costs and delays in a real app.

Proof: read a real trace and cut its cost.

| Id | Title and plain line | Interview question | The idea that the pictures carry | Follow-up round |
|---|---|---|---|---|
| `trace` | **Tracing and observability**<br>Follow one request through every step | A user says that the assistant gave a wrong answer yesterday. How do you find out what happened? | One id follows the question through every step. | What do you save, and what do you never save? Which numbers go on the dashboard? You can’t repeat the problem: what now? |
| `cost` | **Cost and prompt caching**<br>Find out what you pay for, and pay less | Your AI feature costs three times the plan. Where do you look first? | Count the tokens of one question, and find the largest part. | What does a prompt cache save, and when does it not? One user causes half the cost: what do you do? The cheap model needs two tries: is it cheap? |
| `speed` | **Latency and streaming**<br>Make users wait less | Users wait ten seconds for an answer. How do you make it faster? | The time to the first word, and the time to the last one. | Why SSE and not WebSocket? What breaks when you stream JSON? Which steps can run at the same time? |
| `private` | **Data privacy**<br>Keep personal data away from an outside model | How do you keep personal data away from an outside model? | Remove it, replace it, or keep it in the house. | The replaced name must come back in the answer: how? Your logs have it too: what now? A user asks you to delete their data: where is it? |
| `ship` | **Deploying AI apps**<br>Put your app online, and go back when it breaks | How do you bring a change of a prompt or a model to your users without a surprise? | A change goes through a gate with tests, reaches a few users, and can go back. | Where do the keys live? The new version is bad after an hour: what do you do? What is different from a normal release? |
| `serve` | **Serving open models**<br>Run your own model, and know what it costs | When do you run your own model and not call an API? | The machine costs the same when nobody asks, so use decides. | Which size fits your machine? How do many users share one model? What do you have to do yourself now? |

What this chapter must add to the lessons before it:
- `cost` and `speed` start from one real trace. `running`, `call` and `choose` already explain the cache, the bill and the time to the first token. New are limits for each user (`cost`) and steps at the same time (`speed`).
- `ship` has only the rollout, the way back, and prompt and model as one version. The gate is in `release`, and the comparison of two versions is in `abtest`.
- `serve` is about the decision, and about the price of a token when the machine is half empty. `running` already has the memory, the number of chats and batching.

## 7. Building a complete AI system (`interview`)
Design one system, build it, and explain your choices.

Proof: a design in 45 minutes, and a build with AI in two hours.

| Id | Title and plain line | Interview question | The idea that the pictures carry | Follow-up round |
|---|---|---|---|---|
| `design` | **AI system design**<br>Draw a whole system in 45 minutes | Design a support assistant for a shop with a million customers. You have 45 minutes. | Ask, draw the one path of a question, then go deep in two places. | What breaks first with ten times the users? What do you leave out of version 1? How do you know that it works? |
| `defend` | **Presenting your project**<br>Explain what you built, and why | Walk me through an AI system that you built. What would you change today? | One question from the click to the answer, one number, one mistake. | Why this and not the simple way? How did you get the test data? What did the AI write, and how do you know that it is right? |

## Optional
| Id | Lesson | Question |
|---|---|---|
| `memory` | Memory across chats | How does an assistant remember a user from last month? |

## Not on this site
Training a model from zero, step-by-step courses for one framework, and live coding.

## Order of work
Chapter 1 first, then 2, then 3 and 4 at the same time, then 5, 6 and 7. A chapter opens when all of its lessons, cases and sources are checked.
