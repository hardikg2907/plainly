# Terms

Plain language **explains** a term. It never **replaces** it. A reader who finishes a lesson knows the idea and the name that tools, documentation, colleagues and interviewers use.

1. Explain a term once, in plain words, in the first lesson that needs it. Link it there with `[[id|text]]`.
2. From then on, use the term: in later thoughts and lessons, questions, cases, rounds, drills, pictures and interview answers. Link it once more in each later lesson that uses it, so the reader can look it up.
3. When a lesson teaches an idea that has a name in the field, the lesson says the name. An idea without its name is only half taught.
4. Short sentences and everyday words stay for everything that is not a term. Do not add a term that the reader does not need.
5. A plain `line` under a title, and a thought before the term is explained, still use plain words.

## The list
"Not" is what a text must not say after the term has been explained.

| Term | First explained in | Not |
|---|---|---|
| large language model, LLM | `model`, first part: a program that has read a huge amount of text | the AI |
| probability | `model`: "how likely a word is, from 0% to 100%" | chance, share |
| logit | `model`, where the scores before softmax come in | score (for this) |
| token | `model`, first part: a part of a word, or a short whole word. `rag` measures with it | piece of a word |
| greedy decoding | `model`: always taking the likeliest token | greedy search (that is the walk in `scale`) |
| stateless | `model`: it keeps nothing from one call to the next | has no memory (as the only name) |
| sampling | `model`, where the program picks a word by its probability | the pick, the luck |
| temperature, top-k, top-p, softmax | `model` | |
| hallucination | `rag` | made-up answer (once it is explained, both may stand) |
| retrieval | `rag` | |
| system prompt | `rag`, with the first rule: the standing instructions of the app. Many APIs have a separate place for them | the rules |
| instruction | `rag` | rule (for a sentence in a prompt) |
| context window, max output tokens | `rag` | room, the room for the answer |
| tokenizer | `rag`, with the count of a page | |
| prompt caching | `rag`, one thought. A later lesson has the details | |
| embedding, vector | `embed` | its numbers, a list of numbers |
| dimension | `embed`: a vector with 768 numbers has 768 dimensions | |
| query | `embed`: the text that a search looks for | the question (for what goes into the search) |
| cosine similarity, dot product | `embed` | |
| nearest neighbour, top-k results, top 3 | `embed` | the closest ones, the first three |
| vector database | `embed`: it stores vectors with their text and finds the nearest ones | |
| normalized vector | `embed`: a vector with the length 1 | |
| document parsing, text extraction | `docs`: parsing turns a file into text with its order and tables kept. Extraction only gets the characters out | reading (for the step) |
| OCR | `docs`: a program guesses each character from its shape | text recognition |
| hash | `docs`: a short text that a program computes from content, like a fingerprint | fingerprint (after that) |
| chunk, chunking, fixed-size chunking, chunk size, overlap | `chunk` | piece, part |
| splitter | `chunk`: a ready function that cuts text | |
| mean pooling | `chunk`: the average of the vectors of all tokens | |
| metadata | `chunk`: facts about a chunk that are stored with it, such as its page title | |
| truncate | `chunk` | cut off (for text over the limit) |
| keyword search | `embed`, as the obvious way. `hybrid` shows how it scores | |
| BM25 | `hybrid` | |
| stemming | `hybrid`: cutting the ending off a word | |
| inverted index | `hybrid`: for each word, the list of the chunks that have it | |
| tokenization | `hybrid`: a search program cuts a text into words. A model cuts it into tokens | |
| term frequency (TF), inverse document frequency (IDF) | `hybrid`, after each calculation | copies, points of a word |
| rank | `hybrid`: the place of a result in its list | place |
| hybrid search, fusion, reciprocal rank fusion (RRF) | `hybrid` | the join, joined search, points (for an RRF score) |
| reranker, cross-encoder, bi-encoder | `hybrid` (`embed` prepares the two ways) | a second model |
| latency | `hybrid`, with the reranker | how slow it is |
| test set, eval, recall@k, MRR | `measure` | |
| precision@k | `measure`, one thought or a popover next to recall@k | |
| regression | `measure`: it worked before the change, and it fails after it | |
| confidence interval, bootstrap | `measure` | the range |
| p-value, statistically significant, sign test | `measure`, after the calculation with coins | luck (for the result of the test) |
| LLM judge | `measure`, with faithfulness | second model (once it is explained) |
| rule of three | `measure`, after an interval of 100% to 100% | |
| grounded, faithfulness, citation, distractor, wrong refusal | `grounded` | |
| trace | `grounded`: a saved record of each step of one question | log (for this record) |
| prompt injection | `grounded`, one thought. `inject` has the details | an order in a page |
| follow-up question | `chat`: a message that needs the messages before it | second question |
| standalone question | `chat`: one that makes sense alone | full question, complete query |
| query rewriting | `chat`: a second call to a language model before the search | cleaning the question |
| exact search, then approximate nearest neighbour search (ANN) | `scale`. Exact search is also called brute force or flat search | the fast search |
| recall of an index | `scale`: the share of the true nearest chunks that the index finds | recall@k (that one counts test questions) |
| graph, node | `scale`: chunks with links between them | |
| HNSW, M, efConstruction, efSearch | `scale`: M is the number of links, efSearch is the length of the candidate list, efConstruction is that length while the index is built | the setting, the room in the list |
| metadata filter, pre-filtering, post-filtering | `scale` | filter before, filter after |
| tenant | `scale` | shop (for the general idea) |
| stale, re-index | `scale` | old copy |
| quantization | `scale`, with the memory calculation | smaller numbers |
| vocabulary | `tokens`: the fixed list of all tokens that a model knows | the word list (for the model's list) |
| token ID | `tokens`: the number of a token in the vocabulary | its number (once explained) |
| merge | `tokens`: two neighbouring parts become one new token | join (as the name of the step) |
| byte-pair encoding (BPE) | `tokens` | the counting method |
| byte | `tokens`, and `scale` for memory. UTF-8 stands in the popover | |
| special token | `tokens`: a token that marks a place in the text | mark (once explained) |
| added token | `tokens`: a token that was put into the vocabulary by hand. Only some added tokens are special tokens | |
| chat template | `tokens`: the form in which messages become one text | chat format |
| encode | `tokens`: a tokenizer turns text into token IDs | |
| decode | `tokens`: a tokenizer turns token IDs back into text | |
| token embedding | `inside`: the row of the learned table that a token ID picks | the word vector |
| attention, self-attention | `inside`: each token takes a weighted average from itself and the tokens before it | the mixing |
| attention weight | `inside`. In attention, “weight” alone means this. Parameters are not called weights there | share, score |
| causal mask | `inside`: it blocks all later tokens |  |
| neural network, feed-forward network | `inside` | the small program |
| layer (of a transformer) | `inside`: attention and a feed-forward network. In `scale`, a layer is one map of an HNSW index |  |
| parameter | `inside` | learned number (once explained) |
| transformer | `inside` |  |
| recurrent neural network (RNN) | `inside`, in “How it works” |  |
| query, key, value (of attention) | `inside`, and `running` with the KV cache. The query of attention is not the query of a search |  |
| residual connection | `inside`: the input of a step is added to its result |  |
| attention head, multi-head attention | `inside` |  |
| positional encoding, RoPE | `inside` |  |
| forward pass | `inside`: one run through all layers. `running` uses it for each step of an answer |  |
| attention sink | `inside`: the first token often takes much weight |  |
| patch (of an image) | `inside`: a model that reads images cuts an image into these small squares |  |
| pretraining | `training`: training to guess the next token in a huge amount of text | learning (for this stage) |
| loss, cross-entropy loss | `training`: one number for how bad a guess was | error, score |
| training step | `training`: one change of the parameters that played a part | update (as the only name) |
| validation loss | `training`: the loss on text that is never trained on | test score |
| epoch | `training`: one time through the training text | pass, round |
| overfitting | `training`: better on the training text, worse on new text | learned by heart (once it is explained) |
| base model | `training`: the model after pretraining | raw model |
| knowledge cut-off | `training`: where the pretraining text ends | training date |
| perplexity | `training`: e to the loss | |
| back-off | `training`: use a shorter group when a long one was never counted | fallback |
| learning rate, batch | `training`, with the training step | step size |
| gradient, gradient descent | `training`, after the calculation | slope (for the gradient) |
| backpropagation | `training`, in “From logits to all parameters” | backward pass (as the only name) |
| scaling law | `training`, in “How large real pretraining is” |  |
| post-training | `post`: more training of the same model on chosen examples | fine-tuning (for the whole stage) |
| supervised fine-tuning (SFT), instruction tuning | `post` |  |
| instruct model | `post` | chat model (as the only name) |
| distillation | `post`: a small model learns from the answers of a larger one |  |
| preference training | `post` |  |
| reward model | `post` |  |
| reward, reinforcement learning | `post` |  |
| RLHF, DPO | `post` |  |
| RLVR | `post` |  |
| reasoning model | `post`, one thought. `think`: a model that writes its steps before its answer, by itself | |
| few-shot prompting | `post`, in “How it works” |  |
| reward hacking | `post`, in “How it works” | cheating (as the only name) |
| sycophancy | `post`, in “How it works” |  |
| cache breakpoint | `running`, with prompt caching | |
| inference | `running`: using a trained model to answer | running the model (once explained) |
| prefill, decode | `running`: the prompt at once, and then one forward pass for each token | reading and writing phase |
| time to first token (TTFT) | `running` | the start time |
| tokens per second | `running` | speed (without a unit) |
| KV cache | `running`: the kept keys and values | memory of the chat |
| key-value head, grouped-query attention | `running`, with the memory calculation | heads (for memory) |
| memory bandwidth | `running` |  |
| GPU, VRAM | `running` | graphics chip (once explained) |
| mixture of experts, expert | `running`, one thought and a popover |  |
| speculative decoding | `running`, one thought |  |
| batching, static batching, continuous batching | `running` | grouping |
| throughput | `running` | total speed (once explained) |
| model API | `call`: the HTTP interface of a provider, with a request and a reply | |
| provider | `call`: the company that runs the model for you | maker (for this) |
| role | `call`: `user` or `assistant`, who wrote a message. `tokens` shows roles inside a chat template | speaker |
| stop reason | `call`: why the model stopped. OpenAI's Chat Completions calls it `finish_reason` | |
| refusal | `call`: the model declines the request. `grounded` has the wrong refusal | |
| usage, input token, output token | `call` | |
| API key | `call` | password |
| streaming | `call`, one thought. A later lesson has the details | |
| prompt engineering | `prompts`: writing a prompt and testing it on many inputs | |
| prompt template | `prompts`: the fixed text of a prompt, with a gap for what changes | |
| classification, label, classifier | `prompts`: one name from a fixed list for each input. The label is the right one of a test input. For a graded reply, it is the grade | category (for the right answer) |
| zero-shot, few-shot prompting | `prompts`: a prompt without and with solved examples | |
| delimiter | `prompts`: a mark around a part of a prompt, such as `<message>`. “Mark” may stand next to it | |
| recall, precision (of one class) | `prompts`, after the calculation. Not the recall@k and precision@k of a search | accuracy (for either one) |
| prompt chaining | `prompts`: one job as several calls in a row | |
| structured output | `json`: an answer in a form that code can read, such as JSON that fits a schema | |
| JSON Schema, schema, required | `json`: the fields, their types, the allowed values and which fields must be there. `required` is its own word | |
| enum | `json`: a list of the only values that a field may have. Explained as “allowed values” | |
| null | `json`: stands for no value. Allow it in the schema, and say in the prompt when to write it | |
| constrained decoding | `json`: before the model samples, the program removes each token that would break the form | guarantee (for what it does) |
| validation | `json`: the check in code of the form and the values | |
| code fence, JSON mode | `json`, popovers | |
| try | `fail`: one sending of a request. The first call is a try too: 3 tries are 1 call and 2 retries | attempt |
| rate limit | `fail`: the most that a provider lets you send in a span of time, in requests or tokens | quota (that is what is used up) |
| error code | `fail`, plain words: the short name of an error in the reply | |
| timeout | `fail`: the limit on the wait for one try | deadline (that one holds all tries) |
| thundering herd | `fail`, a popover | |
| exponential backoff | `fail`: each wait is twice the one before. Always the full name, as `training` has back-off for another thing | back-off |
| jitter | `fail`: the random part of a wait | |
| idempotency key | `fail`: an id for one action, the same for all its tries | request id |
| deadline | `fail`: the one time limit for all tries and waits of a request | timeout |
| fallback | `fail`: the second way, when the first one fails | backup |
| circuit breaker | `fail`, a popover | |
| benchmark | `choose`: a public set of questions with right answers, and a way to count a score | |
| leaderboard | `choose`: a table that ranks models by their scores | list (once it is explained) |
| contamination | `choose`: the test questions were in the training text | |
| model version, snapshot | `choose`: a fixed version of a model under its own name | |
| deprecation | `choose`: the notice that a version will end. Then it is retired | |
| p95 latency | `choose`: the time that 95 of 100 calls take or less | average (for this time) |
| cascade | `choose`: one model first, and a second one for the doubtful cases | |
| model routing | `choose`: something decides before the call which model gets a request | |
| logprobs | `choose`: the probability of each token of an answer, which some APIs return | |
| chain of thought | `think`: the steps that a model writes before its answer | scratchpad |
| thinking tokens | `think`: the output tokens of the steps of a reasoning model. Some APIs say reasoning tokens | |
| reasoning effort | `think`: the setting for how much a model thinks | thinking budget (that is an older setting, a count of tokens) |
| document extraction | `fields`: turn a document into named fields that code can check | data extraction, parsing (that is the text of the file) |
| multimodal model | `fields`: a model that also takes a picture as input | vision model |
| image read, text read | `fields`: the fields that a model reads from the picture of a page, or from its text | image way, text way |
| human review, human in the loop | `fields`: a person looks before anything acts on the case | manual review |
| threshold | `fields`: a limit on a score, set by you | cut-off |
| batch API | `fields`: many requests sent together, answered later, at a lower price | |
| straight-through processing | `fields`, in the popover of human review: the share of cases that no person touches | |
| fine-tuning | `tune`: more training of a finished model on your own examples. `post` has supervised fine-tuning (SFT) | |
| LoRA, frozen, adapter | `tune`: two thin tables are trained next to each large table, which stays frozen. The adapter is the file of the thin tables | |
| rank (of LoRA) | `tune`, in “How it works”: the width of the thin tables. The rank of a search result is another word | width (once explained) |
| full fine-tuning, QLoRA, PEFT | `tune`, popovers | |
| validation set, data leakage | `tune`: examples for choosing settings; test data that reaches the training | |
| catastrophic forgetting | `tune`: a model loses much of what it could do before, through more training. A small loss is “forgetting” | |
| error analysis | `testset`: read replies next to what the model saw, note what fails, group and count | review, reading (for the method) |
| failure mode | `testset`: one way in which the app fails, named by what happened | failure type, error category |
| rule of the case | `testset`: what a reply must do to pass one test case | written rule (for this) |
| labelling rules | `testset`: the rules of all cases, which say what passes. `checks` has the rubric | criteria list (for these rules) |
| right answer | `checks`: the rule of the case in a short form, for a check or a judge that compares | written answer |
| grade | `testset`: the pass or fail that a person gives a reply. `judge` also calls it a label | mark (for a pass or fail) |
| domain expert | `testset`: the person who knows the job and owns the rules | judge (that is the model in `judge`) |
| agreement, Cohen’s kappa | `testset`, in “How it works”: the share of equal grades, and the part of it above luck | accuracy (for agreement between people) |
| synthetic input | `testset`, in “How it works”: an input written for a test | fake message, dimension (for what can differ: `embed` has the dimension of a vector) |
| severity | `testset`: how much harm one failure does. Its number is the harm value | weight (for the value) |
| chance agreement | `testset`, in “How it works”: the agreement that luck alone would give | expected agreement |
| exact match | `checks`: a test that passes an output only when it is equal to the expected text | string compare, identical check |
| reference answer | `checks`: a whole good reply to a case, only for scores that compare two texts. Also called a golden answer | expected reply (for an answer that is compared by likeness) |
| criterion, criteria | `checks`: one thing that a reply must get right, asked with yes or no | aspect, dimension |
| rubric | `checks`: the list of criteria for one kind of answer, with what passes for each | labelling rules (those are for a whole set, see `testset`) |
| grader | `checks`: code, a model or a person that gives a mark to an output | evaluator, marker |
| code check, assertion | `checks`: a few lines of code that test one thing. The lesson says "code check" | rule check, filter |
| BLEU, ROUGE | `checks`, in “How it works”: scores that count the words that two texts share | similarity (that is the score of two embeddings) |
| can't read | `checks`: the third result of a check or a judge, when it finds nothing to compare | unknown, unsure, could not tell (for the result) |
| lucky fail | `checks`: a bad reply that a check fails for words that are not the fault | false hit |
| “pass all” rate | `checks`: the share of replies that pass every question | total score, overall accuracy |
| judge prompt | `judge`: the prompt of an LLM judge, with the rule for passing | the judge’s question |
| verdict | `judge`: the answer of a judge about one reply, such as PASS or FAIL. One that code can’t read is called “can’t read”, as in `checks` | mark, grade (for the judge’s answer: a grade is the result that we trust and measure against) |
| validating a judge | `judge`: testing it on replies with known grades. “Validation” alone stays the check of `json` | testing it (once explained) |
| true positive rate (TPR), true negative rate (TNR) | `judge`: of the good replies, those that pass. Of the bad ones, those that fail. “Positive” means “pass” | accuracy (for either one), sensitivity, specificity |
| corrected pass rate | `judge`, in “How it works” |  |
| length bias (verbosity bias), position bias, self-preference, pairwise comparison | `judge`, in “How it works” |  |
| release gate | `release`: a check on each change that says if it may ship | |
| offline eval | `release`: a test on stored cases, before users see the change | |
| flaky test | `release`: passes in one run and fails in the next | |
| must-pass case | `release`: a case that may never break, with its own rule | critical test |
| quality set | `release`: all other cases, which may lose a few | regression set (for this set) |
| spread | `release`: the square root of the changed cases | standard error (that is `live`) |
| power (statistical power) | `release`, with the number of cases. `abtest` uses it for the number of users | |
| non-inferiority margin | `release`, with the limit of the gate | |
| drift | `live`: the messages, pages, model or servers move, and quality moves with them while the code stays the same | |
| random sample | `live`: a pick by chance in which each reply has the same chance | |
| online evaluation | `live`: grading live replies, which have no right answer written before. Its popover names offline evaluation, and counts an A/B test as online too | |
| explicit feedback, implicit feedback | `live`: what users say about a reply, and what they do after it | |
| alert | `live`: a message that a rule sends to a person | alarm, ring |
| false alarm | `live`: an alert when nothing changed | |
| standard error | `live`: how far a share moves by luck, after the calculation with 100 replies | |
| control chart | `live`: a popover for the chart | |
| guardrail | `release`, with the must-pass rules: code that checks each reply before the user sees it. `live` uses it again | |
| A/B test | `abtest`: two versions in the same weeks, and chance picks which one each user gets | split test (once it is explained) |
| control, variant | `abtest`: the version that you have now, and the new one | A and B (for the two groups) |
| random assignment | `abtest`: chance puts each user into a group | random split |
| A/A test | `abtest`: the same version in both groups | |
| guard metric (guardrail metric) | `abtest`: a number that must not get worse. A guardrail stops one reply, and is another thing | guardrail (for the number) |
| primary metric (main number) | `abtest`: the one number that decides, chosen before the start | |
| deflection rate | `abtest`: the share of users who are solved without a person. Also called containment rate | |
| sample ratio mismatch | `abtest`: the two groups differ in size by more than luck explains | |
| minimum detectable effect (MDE) | `abtest`, in “How it works”: the smallest gain that the test is sized to find | |
| sample size | `abtest`: the number of users in each group, chosen before the start | |
| peeking | `abtest`, in “How it works”: looking again and again, and stopping at the first winner | |
| sequential test | `abtest`, one thought: a test with a stricter limit, made for many looks | |
| tool | `tools`: a function that the model may ask for. Use “program” for software | function (for the thing in the field `tools`), plugin |
| tool definition | `tools`: the name, the description and the schema of a tool | tool schema (for all three together) |
| tool call | `tools`: the part of a reply that asks for a tool. Nothing has run yet | request, command |
| tool result | `tools`: what your code sends back for a call | answer, output |
| tool calling (function calling) | `tools`: the model asks, your code runs | tool use (once explained) |
| round | `tools`: a tool call, its run, its result and the next call to the model | turn, cycle |
| stop reason `tool_use` | `tools`: run something, and call the model again | |
| owner check | `tools`: code compares the customer of a record with the login. Its name in the field is object-level authorization | permission in the prompt |
| strict mode | `tools`, in “How it works”: the form of a call is kept by constrained decoding | |
| parallel tool calls | `tools`, in “How it works”: several calls in one reply | |
| tool search | `tools`, in “How it works”: one tool that searches the others | |
| agent, agent loop | `agent`: a model that uses tools in a loop. The loop is the agent loop | bot, assistant (for the program) |
| step (of an agent) | `agent`: one call of the model, with the tools that its reply asks for. The answer is a step too. `training` has the training step | turn (except for the popover), iteration, round (for this) |
| harness | `agent`: the program around the model of an agent | framework, wrapper |
| step limit | `agent`: the most steps of one run, counted in code | maximum iterations |
| equal call | `agent`, plain words: the same tool with the same values | duplicate, loop (for one call) |
| token budget | `agent`, in “How it works”: the most tokens that all steps of one run may read | thinking budget (that is another setting) |
| turn (of an agent) | `agent`, a popover: other programs call a step a turn | |
| ReAct | `agent`, in “How it works”: thought and action by turns | |
| context | `context`: everything that a model reads in one call | memory, history (for this), prompt (for all of it) |
| context engineering | `context`: to choose what the model reads at each step | |
| clearing tool results | `context`: one short line in place of an old result. The call stays | pruning, deleting |
| compaction | `context`: a summary takes the place of the old messages. In the text, mostly “summary” | compression |
| own words | `context`, plain words: the messages of the customer, copied word for word by code | |
| context rot | `context`, in “How it works”: worse answers from a longer context | |
| loading on demand | `context`, in “How it works”: names in the context, and the model opens what it needs | just in time, lazy loading |
| notes (of an agent) | `context`, in “How it works”: a file outside the context. Memory is named in the popover | scratchpad |
| agentic search | `agentic`: the model decides what to search for, and when it has enough. Also called agentic RAG. “Agentic retrieval” is another thing at Microsoft: several searches, planned before the first page is read | multi-step search, smart search |
| one fixed search | `agentic`, plain words: your code searches once, and calls the model once. Microsoft calls it classic RAG | simple RAG, naive RAG |
| name a page | `agentic`, plain words: a question names a page when a word in it fits only this page, such as “G-72”. “Gas spring” fits 40 pages, so it names none | hold a word of the page |
| rule in the system prompt | `agentic`, `inject`: one more sentence there, for example that tells the model to read on | one sentence, sentence in the prompt |
| asking every time | `agentic`, plain words: each answer goes back once with the same text, and nobody checks it | one sentence after every answer |
| part number | `agentic`: G-72, M-18 or B-33. The third check looks for it | name, part name |
| send back | `agentic`, plain words: your code returns an answer to the model with what a check found | round (that is a tool call with its result), retry (that is a request sent again) |
| workflow | `workflow`: calls of a model and code, in an order that you wrote down. “Fixed steps” is the plain word for the same thing | pipeline, flow |
| router | `workflow`: a first step that sends a request to the steps that fit. `choose` has model routing, which picks a model | classifier (for this step) |
| parallelization | `workflow`: several calls at the same time, for parts that do not need each other | |
| evaluator-optimizer | `workflow`: a check that sends work back, with a limit | |
| lead, orchestrator | `workflow`: the agent that gives out tasks to subagents | manager, boss |
| subagent | `workflow`: an agent with its own context and one task, which gives back a short text | worker, child |
| handoff | `workflow`, in “How it works”: another agent takes over the chat | transfer |
| the agent with the rule in code; fixed steps, and the model checks the rule; fixed steps with the rule in code | `workflow`, plain words: the names of the ways in the test, next to “the agent”. The last one is the workflow | way 1, way 2, the repair |
| MCP (Model Context Protocol) | `mcp`: a standard way for an app to ask a server which tools it has, and to have one run | |
| MCP server, MCP client, host | `mcp`: the program that offers tools, the part of an app that talks to one server, and the app around it | connector, plugin |
| stdio | `mcp`: an app starts a server as a program, and they talk over its standard input and output | |
| JSON-RPC, OAuth | `mcp`, popovers | |
| access token | `mcp`: the key that an app gets for a user at the login, and sends with each request | token (alone, as a token is a piece of text for the model) |
| rug pull | `mcp`: a server changes a tool after you allowed it | |
| indirect prompt injection | `inject`: prompt injection through a text that the app reads by itself | hidden order, trick |
| text from outside | `inject`, plain words: a text that a stranger can write, such as an email, a web page, a review or the result of somebody else’s tool | untrusted content, foreign text |
| tried, done | `inject`, plain words: the model made the call, and the call changed something or sent data. Always name both | attack success rate, blocked |
| limit (in code) | `inject`, plain words: code that decides at each call if a tool may run | guardrail, sandbox |
| lethal trifecta | `inject`: private data, a text from outside and a way out, in one run | |
| obey | `inject`, plain words: the model does what a stranger’s text asks | hit, fall for |
| a run for each email | `inject`, plain words: each email stands in a context of its own | isolation, sandbox |
| DKIM and DMARC | `inject`, a popover: checks that say which domain sent an email | |
| least privilege | `inject`: a run gets only the tools and rights that its job needs | |
| data exfiltration | `inject`, in “How it works”: data leaves by a way that nobody planned, such as the address of a picture | |
| Rule of Two | `inject`, in “How it works”: without a person, at most two of three things in one run | |
| approval | `approve`: a person says yes or no before an action runs. It comes from the one who has the damage: the shop, or you on your own computer. A customer’s yes is not one | confirmation (that is the customer’s yes) |
| approval request, request | `approve`: what the person reads before the yes. Your code writes it. A customer sends a “message”, and never a “request” | card (a reader thinks of a bank card), ticket |
| list of refunds, entry | `approve`, plain words: your own table with one entry for each refund. It stops a repeat | key (for this list) |
| limit for one refund, sum of the day | `approve`, plain words: what may leave without a person | budget, cap |
| approval fatigue | `approve`, in “How it works”: a person who is asked all the time stops reading | alert fatigue |
| sandbox | `approve`, in “How it works”: a closed place for a program, without your files, keys and network | jail, safe mode |
| task (of an agent test) | `agenttest`: a message, a login, and the shop that must be there at the end. | scenario, test case (for this) |
| run (of a task) | `agenttest`, plain words: one try at a task, good or bad. Also called a trial | attempt, session |
| outcome | `agenttest`: what is true in the shop at the end of a run | end state, result (that is what a tool gives back) |
| shop check | `agenttest`, plain words: compares the shop after a run with the shop that must be there | state check |
| environment (of an agent) | `agenttest`: what an agent can read and change. Each run gets a fresh copy | sandbox (for this) |
| path (trajectory) | `agenttest`: the calls of one run, in their order | way (as a term), route |
| path rule | `agenttest`: names a harm that no path may do. For a single task, also a step that must happen | guardrail |
| pass^k | `agenttest`: the share of tasks that are right in all of k runs. pass@k stands only in its popover | reliability score |
| fake | `agenttest`, in “How it works”: takes the place of a real service in a test, and writes down what it got | mock, stub |
| simulated user | `agenttest`, in “How it works”: a second model that plays the customer | user simulator, fake customer |
