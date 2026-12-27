# Sources

Where the facts in the lessons come from. This page is for the people who write the next chapters. Readers see the short list under each lesson, in `sources`.

We checked each claim against a page that we opened, or we measured it again. Where neither was possible, the table says so. Last check: 26 December 2026.

| Verdict | What it means |
|---|---|
| supported | The source or the measurement says the same. |
| too strong, fixed | It was partly true. The table shows the new text, and the old one after “Before”. |
| wrong, fixed | The source or the measurement says something else. |
| our own advice | We found no source. It is a choice, and an interview answer can differ. |

A quote is short and exact. For a page that changes, the link shows what it says now, and that may differ from what we read.

## What we measured
- `src/data/model.json`: 50 answers from `qwen3.5:2b` for each question. Record them with `scripts/record_model.mjs`.
- `src/data/search.json`: 40 made-up help pages and 38 questions with `embeddinggemma`. Build it with `scripts/build_search_data.mjs`.
- `src/data/model-deep.json`: high temperatures, and the chance of right and wrong answers, with `qwen3.5:2b`. Record it with `scripts/measure_model.mjs`, which also writes `public/data/model_logits.json`.
- `src/data/rag-alone.json`: one answer for each of our 38 questions, without and with the right page. `src/data/rag-tokens.json`: the tokens of each page, as the model counts them.
- `src/data/chunk-deep.json`: more sections in one piece, and one sentence at the end of a long text, with `embeddinggemma`. Measure them with `scripts/measure_chunk.py`.
- `src/data/hybrid-typed.json`: five ways of typing the 24 codes, a word count, and other words for the plain questions. Measure them with `scripts/measure_hybrid.mjs`.
- `src/data/grounded-deep.json`: the place of the right page among all 40, and 100 checked quotes, with `qwen3.5:2b`. Score them with `scripts/measure_grounded_deep.py`.
- `src/data/grounded-keyboard.json`: the keyboard question of `grounded`, 20 answers for each setting, with `qwen3.5:2b`. Measure it with `scripts/record_grounded.mjs` and `--keyboard`.
- `src/data/scale-walk.json`: a greedy walk on one layer of our 58 pieces, and the size of an index file. Measure it with `scripts/measure_scale_walk.mjs`.
- `src/data/measure-ranges.json`: how far each score moves in 10,000 new draws. Calculate it with `scripts/measure_measure.py`.
- `src/data/chat-search.json` and `src/data/chat-rewrite.json`: two sets of made-up chats, the rank of the right page for each kind of query, and the rewrites of `qwen3.5:2b`, which we read and marked. Build them with `scripts/measure_chat.py`.
- `src/data/docs-table.json`, `docs-grades.json`, `docs-scan.json` and `docs-text.json`: a made-up guide in two columns, a price list and a scanned sheet of codes, with `qwen3.5:2b`, `embeddinggemma` and the OCR of macOS. `scripts/measure_docs.py` can repeat the answers of the table test. The search, the scan and the PDF files were measured once, and the script only collects their results.
- `src/data/opposites.json`: 12 sentences, each with its opposite and with the same meaning in other words. Measure them with `scripts/measure_opposites.mjs`.
- `public/data/vectors.json`: the embeddings of the 40 pages and 14 questions, for the code that readers write. Build it with `scripts/build_vectors.mjs`.
- `src/data/scale.json`: an HNSW index against the exact search, and a filter for one customer. Build it with `scripts/measure_index.py`.
- `src/data/rerank.json`: two rerankers on our 38 questions. Run `scripts/joined_lists.mjs`, and then `scripts/measure_reranker.py`.
- `src/data/tokens.json` and `public/data/help_words.json`: token counts, token IDs and vocabulary sizes of the tokenizers of `Qwen/Qwen3.5-2B`, `cl100k_base` and `o200k_base`, a small BPE run on the words of our help pages, and letter counts of `qwen3.5:2b`. Build them with `scripts/measure_tokens.py`. It keeps the recorded model answers unless it gets `--ask`, or `--ask-typed` for the one call with typed marks. The Hindi refund page is in `scripts/tokens_hindi.md`.
- `scripts/check_claims.mjs` prints the few numbers in this table that no lesson shows.

These are one small model, one embedding model and 40 short pages. They show what can happen. They prove nothing about all models.

**The index.** 200,000 passages of Wikipedia and 500 questions that people asked Google, both as vectors with 1,024 numbers ([the data](https://huggingface.co/datasets/Cohere/beir-embed-english-v3)). FAISS on an Apple M5, one core, 16 links for each point. The middle time of 500 questions. Other programs ran on the machine, and a second run gave nearly the same times.

| Search effort | Found of the exact top 10 | Pieces compared | Time |
|---|---|---|---|
| exact | 10 | 200,000 | 75 ms |
| 10 | 8.11 | 297 | 0.52 ms |
| 40 | 9.37 | 654 | 0.75 ms |
| 100 | 9.66 | 1,267 | 1.12 ms |
| 400 | 9.88 | 3,882 | 3.28 ms |

With 20,000 pieces, the exact search takes 6.9 ms.

**The filter.** Each piece got one of 100 owners by a random pick, so the owners are made up. A real customer has pieces about similar topics, and that changes the numbers.

| Way | Results, of 10 | Right ones, of 10 | Time |
|---|---|---|---|
| Take the best 10, then filter | 0.11, and none for 448 of 500 questions | 0.11 | 0.45 ms |
| Take the best 100, then filter | 0.99, and none for 178 | 0.99 | 0.93 ms |
| Take the best 1,000, then filter | 8.70 | 8.44 | 8.30 ms |
| Filter on the walk, effort 40 | 5.61 | 2.67 | 0.51 ms |
| Filter on the walk, effort 400 | 10 | 7.82 | 3.09 ms |
| Compare only the 2,000 pieces of the customer | 10 | 10 | 0.63 ms |

FAISS stops its walk after a number of steps. Other engines go on until they have enough results, so “filter on the walk” is better and slower there.

**The rerankers.** Each one sorts the best 20 pages of the joined list. Right page in the first three, on the processor with four threads.

| Questions | Vector search | Joined | ms-marco-MiniLM-L6-v2 | mxbai-rerank-xsmall-v1 |
|---|---|---|---|---|
| Plain, 14 | 13 | 10 | 10 (1 better, 1 worse) | 12 (3 better, 1 worse) |
| Codes, 24 | 16 | 24 | 24 | 17 (7 worse) |
| All, 38 | 29 | 34 | 34 | 29 |
| Time for one question | | | 0.5 s | 1.3 s |

With whole pages and not pieces, the first model finds the same number. The other programs on the machine make these times uncertain. The lost 7 codes are the only change here that luck can hardly explain (p = 0.016).

## 1. How LLMs work

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat, word | A language model writes one likely word after another. | fact | supported | [Claude glossary](https://platform.claude.com/docs/en/about-claude/glossary): “predict the next word” |
| beat | ChatGPT and Claude also write in this way. | fact | supported | [Anthropic, tracing thoughts](https://www.anthropic.com/research/tracing-thoughts-language-model): “Claude writes text one word at a time” [OpenAI, tokens](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens): “The model generates output tokens” |
| miss | A model may plan a little ahead, but no finished answer is waiting. Before: no word about planning. | fact | too strong, fixed | [Anthropic, tracing thoughts](https://www.anthropic.com/research/tracing-thoughts-language-model): “Claude will plan what it will say many words ahead” |
| beat, picture | The chances after “Your lamp will”, and “card” after “pay by credit”. | measured | supported | `model.json`: A new recording gave the same chances. |
| picture | Ten balls land on a strip with the chances of the first gap: 7, 2 and 1. | example | our own example | The shares are measured. The balls are made up. |
| beat | The pick has luck in it, and likely words win more often. | fact | supported | [Claude glossary](https://platform.claude.com/docs/en/about-claude/glossary): “controls the randomness of a model’s predictions” |
| picture | 50 endings of one sentence fall into five groups. At temperature 0, all 50 say 24 hours. | measured | supported | `model.json`: We read all 50 answers again. |
| beat, word | At temperature 0, the model takes the most likely word each time. | fact | supported | [Gemini prompt guide](https://aistudio.google.com/docs/prompting-strategies): “response is always selected” |
| word | Some newer models no longer let you change the temperature. Before: not said. | fact | too strong, fixed | [Gemini prompt guide](https://aistudio.google.com/docs/prompting-strategies): “These models silently ignore in-range” |
| follow-up | At temperature 0, the answers are nearly always the same. | fact | supported | [Claude glossary](https://platform.claude.com/docs/en/about-claude/glossary): “the results will not be fully deterministic” |
| beat, follow-up | Likely is not the same as true, also at temperature 0. | fact | supported | [Kalai 2025](https://arxiv.org/abs/2509.04664): “producing plausible yet incorrect statements” |
| beat | For a well-known fact, the likely words are mostly true. For a fact that the model never read, they only sound true. | fact | supported | [Mallen 2022](https://arxiv.org/abs/2212.10511): “LMs struggle”. with facts about less popular things. |
| beat, picture | Kathmandu: 50 of 50. The year that Deskly opened: 11 different years. | measured | supported | `model.json`: The counts are right. |
| beat | The model knows its training and the prompt, and nothing else. | fact | supported | [Claude glossary](https://platform.claude.com/docs/en/about-claude/glossary): “represents a ‘working memory’ for the model”. for the context window. |
| then, follow-up | A chat app sends the old messages again. The model keeps nothing between two calls. | fact | supported | [Claude Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages): “you send the full conversation history with each request” |
| beat, picture | The lamp: 0 of 50 without the old message, and 47 of 50 with it. | measured | supported | `model.json`: We read the three misses. None names the lamp. Both prompts also started with “You are the support assistant of Deskly, a shop for desk gear. Answer in one short sentence.”, and the second also held the old reply “Thank you for your order.” Neither names a lamp or brass, so they can’t explain the word “brass” in the answers. |
| keep, beat | Question, prompt, model and answer are the core of an AI assistant. Before: “of every AI assistant”. | fact | too strong, fixed | No source can show this for every assistant. |
| beat | The model gives scores, and they are not chances. | fact | supported | [3Blue1Brown](https://www.3blue1brown.com/lessons/gpt): “The values are often negative or sometimes greater than 1” |
| beat, build | Softmax raises e to each score and divides by the total. | fact | supported | [3Blue1Brown](https://www.3blue1brown.com/lessons/gpt): “first raise e to the power of each number” |
| beat | Temperature divides each score before softmax. | fact | supported | [SLP3 ch. 7](https://web.stanford.edu/~jurafsky/slp3/7.pdf): “dividing the logit by a temperature parameter” |
| beat | At temperature 0.5 the chances are squared, at 2 they get the square root. | number | supported | Algebra from e^(score ÷ T). |
| beat, keep | Very many rare words together win too often. | fact | supported | [Holtzman 2019](https://arxiv.org/abs/1904.09751): “over-represented in the aggregate” |
| beat, word | top-k and top-p remove unlikely words. | fact | supported | [SLP3 ch. 7](https://web.stanford.edu/~jurafsky/slp3/7.pdf): “to truncate the distribution to remove the very unlikely words” |
| beat, guess | 100 fact answers: 100, 96 and 7 right at temperature 0, 1 and 2; 71 at 2 with the list cut. | measured | supported | `model-deep.json`: 5 questions, 20 answers each. A small test. |
| beat, build | After “Your lamp will” at temperature 2: “be” 9 of 200, 161 outside the top 20. | measured | supported | `model-deep.json` |
| beat | A polar bear has black skin. | fact | supported | [Wikipedia](https://en.wikipedia.org/wiki/Polar_bear): “black skin” |
| beat | Yamoussoukro is the capital of Ivory Coast. | fact | supported | [Wikipedia](https://en.wikipedia.org/wiki/Yamoussoukro): “became the legal capital of Ivory Coast in 1983” |
| beat | In our test a wrong answer had 69%, and a right one 29%. | measured | supported | `model-deep.json`: 31 questions, some chosen to catch wrong beliefs. Of the answers with a probability above 50%, 20 of 22 were right. At 50% or less, 3 of 9. The Deskly question has no right answer and does not count. |
| picture | The 50 answers ran with settings that leave out unlikely words. | measured | supported | `ollama show qwen3.5:2b`: top_k 20, top_p 0.95, presence_penalty 1.5. |
| source list | Larger models' chances often match how often they are right. | fact | supported | [Kadavath 2022](https://arxiv.org/abs/2207.05221): “larger models are well-calibrated” |
| beat | Always taking the most likely token is greedy decoding, and in long texts it starts to repeat itself. | fact | supported | [Hugging Face, generation strategies](https://huggingface.co/docs/transformers/main/en/generation_strategies): “selects the next most likely token at each step” and “it begins to repeat itself” |
| beat, picture | Temperature is a number in the call, and tools such as Ollama and Hugging Face Transformers apply it. | fact | supported | [Ollama, Modelfile](https://docs.ollama.com/modelfile): “The temperature of the model”. [Hugging Face, generation](https://huggingface.co/docs/transformers/main/en/main_classes/text_generation): `temperature`, `top_k`, `top_p` |


## 2. RAG basics

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat, picture | Without the page, 39 of 50 answers say 30 days. With it, 46 say 14 days and 4 say 30. | measured | supported | `model.json`: We read all 100 answers again. |
| beat | The model wrote a time that sounds normal for a shop. Before: “what many shops say”. | fact | too strong, fixed | We did not count what shops say. |
| beat, word | A hallucination sounds right but is false, or is not in the given text. Before: “has no source”. | fact | too strong, fixed | [Claude, reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations): “factually incorrect or inconsistent with the given context” |
| beat | Even the right answers without the page were only luck. | measured | supported | `model.json`: The prompt had only the question, and 7 of 50 answers say 14 days. |
| beat | The four wrong answers mix up the two rules on the page. Before: “a small model can mix them up”. | measured | too strong, fixed | `model.json`: The four answers use the 30-day rule for earbuds. Nothing shows that the size of the model is the cause. |
| beat, miss | Training a model again for new facts is slow and expensive. | fact | supported | [AWS, what is RAG](https://aws.amazon.com/what-is/retrieval-augmented-generation/): “costs of retraining FMs for organization or domain-specific information are high” |
| then | A changed page changes the next answer, without new training. | fact | supported | [Lewis 2020](https://arxiv.org/abs/2005.11401): “can be easily updated at test time” |
| beat | “Word by word” really means token by token. | fact | supported | [OpenAI, tokens](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens): “The model generates output tokens” |
| beat, word | A token is a short word or a piece of a longer one. | fact | supported | [OpenAI, tokens](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens): “a character, part of a word, a whole word, or punctuation” |
| picture | “earbuds” is three tokens for our model. | measured | supported | `model.json`: “ear”, “b” and “uds”. |
| beat, picture, follow-up | One page has about 110 tokens, 40 pages have about 4,400, and 5,000 pages have 550,000. | measured | supported | `rag-tokens.json`: qwen3.5:2b counts 4,428 for the 40 page bodies. |
| beat | The limit is 200,000 tokens for some models, and a million or more for others. Before: “others take a million”. | number | too strong, fixed | [Claude, context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows): “Most Claude models have a 1M-token context window”. The page also names models with 200k. |
| word | The answer counts in the context window too. Before: not said. | fact | too strong, fixed | [Claude, context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows): “including the response itself” |
| beat, word | You usually pay for each token. Before: “with every model, you pay”. | fact | too strong, fixed | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing): “MTok”. Prices are per million tokens. A model on your own computer sends no bill. |
| beat, strong answer, case | A model can miss a fact in a very long prompt. | fact | supported | [Chroma 2025](https://www.trychroma.com/research/context-rot): “performance grows increasingly unreliable as input length grows”. [Claude, context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows): “As token count grows, accuracy and recall degrade”. [Liu 2023](https://arxiv.org/abs/2307.03172) found the middle worst. Chroma tested 11 places in its simple task and saw no clear effect of the place, so we write about length and not about the middle. [Gemini, long context](https://ai.google.dev/gemini-api/docs/long-context) reports about 99% for one fact, and less for several. |
| beat | A provider can keep a repeated text and charge less for it. | fact | supported | [Anthropic 2024](https://www.anthropic.com/research/contextual-retrieval): “costs by up to 90%” |
| beat | RAG searches first, and then the model writes from what was found. | fact | supported | [Lewis 2020](https://arxiv.org/abs/2005.11401): “retrieve text documents z and use them” |
| beat, picture | With the wrong page, 23 of 50 answers name a return time. With the rule, 11 do. Before: 19 and 10. | measured | wrong, fixed | `model.json`: The script missed times in words, such as “two years”, and counted “2-year guarantee”. We read all 100 answers one by one. |
| beat | Some answers with the wrong page say 14 days, and that is only luck. | measured | supported | `model.json`: 8 of 50. The page about the guarantee has no return time. |
| picture text | The dots stand at a return time, but the page gives none. Before: “a time that is not on the page”. | measured | wrong, fixed | `model.json`: Some answers say two years, and the page names two years for the guarantee. |
| beat, strong answer | The rule “say that you don’t know” helps, but it does not stop every wrong answer. | fact | supported | [Claude, reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations): “they don’t eliminate them entirely” |
| follow-up | When all the text is small enough, send it every time and skip RAG. | advice | supported | [Anthropic, contextual retrieval](https://www.anthropic.com/research/contextual-retrieval): “you can just include the entire knowledge base in the prompt” |
| follow-up | When the answer is one row in a database, use the database. | advice | our own advice | We found no source, and we need none. |
| follow-up | Fine-tuning is better at changing how a model writes than at adding facts. | advice | supported | [Ovadia 2023](https://arxiv.org/abs/2312.05934): “LLMs struggle to learn new factual information” [Claude glossary](https://platform.claude.com/docs/en/about-claude/glossary): “specific domain, task, or writing style” |
| beat | A rough rule is 1.35 tokens for each word. It gives 3,600 for our pages, and the model counts 4,428. | measured | supported | [OpenAI, tokens](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens): “1 token is approximately three-quarters of a word”. `rag-tokens.json`: plain pages 1.32 per word, code pages 1.79. |
| beat | A model has facts from training, and it reads the prompt like an open page. Rare facts get lost. | fact | supported | [Karpathy, transcript](https://lapasserelle.com/documents/how_llms_work.pdf): “Knowledge in the parameters of the neural network is a vague recollection.” [Mallen 2022](https://arxiv.org/abs/2212.10511): “LMs struggle with less popular factual knowledge” |
| beat | In a study, models learned new facts slowly by fine-tuning, and then made things up more often. | fact | supported | [Gekhman 2024](https://arxiv.org/abs/2405.05904): “learned significantly slower” and “linearly increase the model's tendency to hallucinate” |
| beat | A fact inside the model has no source and is hard to correct. | fact | supported | [Lewis 2020](https://arxiv.org/abs/2005.11401): “They cannot easily expand or revise their memory, can’t straightforwardly provide insight into their predictions” |
| beat | The answer counts in the context window. | fact | supported | [Claude, context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows): “including the response itself” |
| beat | Stop at the first page that does not fit. | advice | our own advice | The text says that it is our choice. |
| guess, beat | Without a page, 0 of 38 answers say that the model does not know. All 24 codes get an invented meaning, and with the page all 24 are right. | measured | supported | `rag-alone.json`, one answer each, read by hand. |
| beat, ask | With the right page, 1 of 14 everyday answers mixed two rules, and a key-word check passed it. | measured | supported | `rag-alone.json`: the parcel answer. |
| beat | Let your code say “I don’t know” when it has no page. Read answers next to their pages, and show the source. | advice | our own advice | [Claude, reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations) backs up the source: “Make Claude’s response auditable by having it cite quotes and sources”. |
| beat | Libraries such as LangChain or LlamaIndex can search, fill the prompt and call the model. | fact | supported | [LlamaIndex, introduction to RAG](https://developers.llamaindex.ai/python/framework/understanding/rag/): “This context and your query then go to the LLM along with a prompt”. [LangChain, retrieval](https://docs.langchain.com/oss/python/langchain/retrieval): “the retrieval step is always executed before the generation step” |
| beat, picture | OpenAI has the library tiktoken to cut text into tokens. | fact | supported | [tiktoken README](https://github.com/openai/tiktoken): “a fast BPE tokeniser for use with OpenAI's models” |
| beat, picture | Claude has a token counting API. | fact | supported | [Claude, token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting): “Token counting lets you determine the number of tokens in a message before you send it to Claude.” The page calls the count an estimate. |
| beat, word | Prompt caching lowers the price of a repeated text. | fact | supported | [Anthropic 2024](https://www.anthropic.com/research/contextual-retrieval): “costs by up to 90%” |
| beat | A search gives each page a score, and code can treat a low score as no page. | advice | our own advice | `search.json` holds the scores. A limit comes from a test, as the lesson `embed` says. |
| picture | Each prompt in a picture shows the sentences that the test sent. | measured | checked | `scripts/measure_rag.mjs` and `scripts/record_model.mjs`: the sentence about the shop, “Use the page below.”, and the two sentences of `rule`. |
| beat | A provider charges less when a prompt starts with the same text as one just before. | fact | supported | [Claude, prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching): “On subsequent requests with the same prefix, cached content is reused”. The price is in the Anthropic 2024 row above. |
| beat | Set the lowest score that counts with real questions. A wrong page can still score high. | advice | our own advice | Follows from the search scores in `search.json`: a score only orders the pages. |
| beat | Of the 14 everyday answers without a page, some are wrong, some right, and some too vague to judge. | measured | read by hand | `rag-alone.json` next to the pages. Wrong, for example: earbuds “30 days”, parcel “10kg”. Right: Nepal, SKU-4471. Vague: the lost parcel, the lamp after a year. No count, because two readers could disagree about several. |

## 3. Embeddings and vector search

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat, picture | Word search puts “Parcel size limits” first and never finds “Lost deliveries”. | measured | supported | `search.json`: The right page shares no word with the question. |
| beat, word | An embedding is a list of numbers, and similar meanings get similar numbers. | fact | supported | [Sentence-BERT 2019](https://arxiv.org/abs/1908.10084): “semantically similar sentences”. are close together. |
| beat | An embedding model learns from many pairs of texts that belong together. | fact | supported | [E5, Wang 2022](https://arxiv.org/abs/2212.03533): “contrastive”. The model learns from text pairs. |
| beat | Our model gives 768 numbers, and no single number has a meaning that we can read. | fact | supported | [Simon Willison](https://simonwillison.net/2023/Oct/23/embeddings/): “Nobody fully understands what those individual numbers mean” |
| beat, strong answer | Cosine similarity can’t go above 1. | fact | supported | [Gemini embeddings](https://aistudio.google.com/docs/embeddings): “Values range from -1 (opposite) to 1 (greatest similarity)” |
| word | A lower score means less alike. Before: “0 means that they have nothing in common”. | fact | wrong, fixed | [Gemini embeddings](https://aistudio.google.com/docs/embeddings): “Values range from -1 (opposite) to 1 (greatest similarity)”. 0 is in the middle. In our data, unrelated texts often score above 0. |
| beat | 0.53 against 0.35 for the parcel question. The lamp question has its page at place 4. | measured | supported | `search.json`, with one vector for each page, as in the code of the lesson: The search data came out the same in a new run. |
| keep, strong answer | Questions and pages must use the same embedding model. | fact | supported | [Azure, retrieval phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval): “You must use the same embedding model that embedded the chunks” |
| beat | A new model means new numbers for every page. | fact | supported | [Gemini embeddings](https://aistudio.google.com/docs/embeddings): “re-embed all of your existing data” |
| then | With lists of the same length, no error message warns you. Before: “There is no error message”. | fact | too strong, fixed | [Simon Willison](https://simonwillison.net/2023/Oct/23/embeddings/): “The length is defined by the embedding model you are using”. Two lengths can’t be compared, so that case does give an error. |
| then | The pages need numbers once, until their text changes. Before: “only once”. | fact | too strong, fixed | It follows from how it works, and case embed-4 says it. |
| follow-up | pgvector stores the numbers in Postgres. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “Each vector takes `4 * dimensions + 8` bytes of storage” |
| follow-up | A separate vector database makes sense when size or a feature needs it. | advice | our own advice | A choice for each team. |
| follow-up | HNSW links neighbours, is much faster, and can miss a few right results. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “trades some recall for speed” [HNSW 2016](https://arxiv.org/abs/1603.09320): “logarithmic complexity scaling” |
| beat, keep | A model that reads two texts together compares them better, but keeps nothing for later. | fact | supported | [Cross-Encoders](https://sbert.net/examples/cross_encoder/applications/README.html): “Cross-Encoder achieve higher performance than Bi-Encoders”, and it “does not produce a sentence embedding”. |
| then | 10,000 sentences make about 50 million pairs. | number | supported | [Sentence-BERT 2019](https://arxiv.org/abs/1908.10084): “49 995 000 inference computations” |
| beat | All pairs took about 65 hours with BERT, and 10,000 embeddings about 5 seconds with Sentence-BERT. Comparing them took about a hundredth of a second. | number | supported | [Sentence-BERT 2019](https://arxiv.org/abs/1908.10084): “~65 hours”, “~5 seconds with SBERT”, “~0.01 seconds”. This was on one graphics card of 2019. |
| beat, build | The dot product, the length and the cosine of the example arrows. | number | supported | Arithmetic, and the tests of the build calculate it again. |
| beat | A training step turns the arrows. The scores 0.60, 0.73, 0.80 and 0.67 are made up. | fact | supported | [E5, Wang 2022](https://arxiv.org/abs/2212.03533): “contrastive”. The scores follow from the places of the arrows on the grid. |
| then, beat | For 8 of 12 sentences, the opposite has a higher score than the same meaning in other words. | measured | supported | `opposites.json`. We wrote the sentences, so this shows only that it happens. |
| beat | Researchers saw the same with other embedding models. | fact | supported | [Cao 2025](https://arxiv.org/abs/2504.00584): “interpreting negated text pairs as semantically similar” |
| build | The search with real numbers finds “Lost deliveries” first. | measured | supported | `public/data/vectors.json`. The scores are within 0.002 of `search.json`. |
| beat, picture | Embedding models and places for vectors: embeddinggemma on your own machine, OpenAI’s through an API, pgvector for Postgres, Qdrant. | fact | supported | [Ollama library](https://ollama.com/library/embeddinggemma): “on-device”. [OpenAI guide](https://developers.openai.com/api/docs/guides/embeddings): “the embeddings API endpoint”. [pgvector README](https://github.com/pgvector/pgvector): “vector similarity search for Postgres”. [Qdrant](https://qdrant.tech/documentation/overview/): “Each point consists of a vector”. |
| beat, word | Many embedding models, also ours, give vectors of length 1. | fact, measured | supported | [pgvector README](https://github.com/pgvector/pgvector): “normalized to length 1 (like OpenAI embeddings)”. `public/data/vectors.json`: each length is 1.00. |
| beat | Give the model the top 5, not only the first result. | advice | our own advice | [Azure, retrieval phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval) names “top 5 or top 10” for reranked chunks. In our data, the guarantee page is at place 4. |
| beat | Search returns as many pages as you ask for, also when none fits. | fact | supported | It follows from how it works: the build sorts all pages and takes the first k. |
| beat | The flat map only tries to keep similar pages close. | fact | supported | `scripts/build_search_data.mjs` moves the points until map distance follows similarity. |
| beat | Build the new vectors next to the old ones, then switch pages and queries together. | advice | our own advice | It follows from one model for queries and pages. |
| beat, picture | The earbuds question finds “Refund policy” with 0.68. | measured | supported | `search.json`, read by `src/lib/search.ts`. |

## Document parsing

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat | A PDF does not say what is a header, a table or a paragraph. | fact | supported | [pypdf, text extraction](https://pypdf.readthedocs.io/en/stable/user/extract-text.html): “PDF files don’t contain a semantic layer. Specifically, there is no information what the header, footer, page numbers, tables, and paragraphs are.” |
| beat | A scan is a picture and holds no text. | fact | supported | [pypdf, text extraction](https://pypdf.readthedocs.io/en/stable/user/extract-text.html): “If you scan a document, the resulting PDF typically shows the image of the scan.” |
| beat | OCR can take one character for another. | fact | supported | [pypdf, text extraction](https://pypdf.readthedocs.io/en/stable/user/extract-text.html): “The OCR software is not perfect in recognizing the text.” |
| sources | Mistakes of OCR make search and answers worse. | fact | supported | [Zhang 2024](https://arxiv.org/abs/2412.02592): a test set with two kinds of OCR noise, “Semantic Noise and Formatting Noise”. It finds that no OCR of the test “is competent for constructing high-quality knowledge bases for RAG systems” |
| beat | Table tools work best on PDFs that a program made. | fact | supported | [pdfplumber](https://github.com/jsvine/pdfplumber): “Works best on machine-generated, rather than scanned, PDFs.” |
| beat | How a table is written changes what a model answers. | fact | supported | [Sui 2023](https://arxiv.org/abs/2305.13062): “performance varied with different input choices, including table input format” |
| beat | An app saves a hash of each file, and skips a file with the same hash. | fact | supported | [LlamaIndex, document management](https://docs.llamaindex.ai/en/stable/module_guides/indexing/document_management/): “If the hash has not changed, the document will be skipped” |
| beat | The table tool of pdfplumber found 0 of 30 rows with normal settings, and 30 with the columns given and a line drawn. | measured | supported | `docs-table.json`, one made-up price list. With normal settings, it needs drawn lines on both sides of a column. With the columns given it found 29, and the line above the first row gave the last one. |
| beat | Some tools count y from the bottom of the page. | fact | supported | [pdfplumber](https://github.com/jsvine/pdfplumber#char-properties): `y0` is the “distance of bottom of character from bottom of page”, and `top` counts from the top. |
| beat | pdfplumber gives each text with its x and y, and finds tables. Tesseract does OCR. | fact | supported | [pdfplumber](https://github.com/jsvine/pdfplumber): “detailed information about each text character, rectangle, and line. Plus: Table extraction”. [Tesseract](https://github.com/tesseract-ocr/tesseract): “This package contains an OCR engine”. Free licences: MIT and Apache 2.0. |
| beat | Docling looks for the reading order, tables and the text in scans. | fact | supported | [Docling](https://github.com/docling-project/docling): “page layout, reading order, table structure”, “Extensive OCR support for scanned PDFs and images”. Free licence: MIT. |
| beat | A program can find two columns by the empty strip between them. | advice | our own advice | It works on our page. A title across both columns, or a table, needs more. |
| beat | The right row was in the top 3 for 14 of 14 questions, without and with column names. | measured | supported | `docs-table.json`, `embeddinggemma`, one row in each chunk. With five rows in each chunk, it was 12 of 14 both times. |
| guess, beat | With the right row, 2 of 14 answers were right without names, and 14 with names in each row. The header row above a block of five rows also gave 14. | measured | supported | `docs-table.json` and `docs-grades.json`, read by hand. |
| beat | With an instruction to say “I don’t know”, No answer was right without names, and 8 with names. | measured | supported | `docs-table.json` and `docs-grades.json`, read by hand. |
| beat | The scan gave 213 of 222 characters right, and 23 of 30 codes. All 7 wrong codes were built from look-alike characters. | measured | supported | `docs-scan.json`, the OCR of macOS, one sheet. |
| beat | At a low quality (60 dpi), 9 of 30 codes were wrong and 6 more were missing from the text. | measured | supported | `docs-scan.json`. |
| beat | A handbook with and without its headers and footers did not change the top 3 result for our help pages: 29 of 38 both times. Ten questions about the handbook found 9 or 10 pages with the lines and without them, for three chunk sizes. | measured | supported | `docs-table.json`. The handbook of 5 pages stood next to the 40 help pages. The ten questions are only in the raw results. |

## 4. Chunking

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat | One point for a long text stands for all its topics, so it can’t be as close to each one as a point of its own. | fact | supported | `search.json`: Measured on one model: 0.30 for all normal pages in one chunk, and 0.53 for the section with the answer, with its page title. |
| beat, strong answer | Very small pieces lose the sense. | fact | supported | [Azure, chunking phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-chunking-phase): “Chunks that are too small and don't contain sufficient context” |
| beat, picture | 12-word chunks find 6 of 14 answers, 48-word chunks and sections find 13. Before: “the place of the cut makes the difference”. | measured | too strong, fixed | `chunk-cuts.json`: the size made the difference. The sections also have the title of their page, and the picture says so. Without it, they find 12. |
| beat | Whole pages also find 13, but send 138 words and not 53. | measured | supported | `search.json`: Computed again. |
| beat, strong answer | Cut at the headings. | advice | supported | [Azure, chunk documents](https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents): “heading syntax that can be used to chunk data by sections” |
| beat, strong answer | Put the page title on each piece. | advice | supported | [Azure, chunk documents](https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents): “append the document title to chunks” [Anthropic, contextual retrieval](https://www.anthropic.com/research/contextual-retrieval): “prepending chunk-specific explanatory context to each chunk” |
| beat, word | Overlap repeats the end of one piece at the start of the next. | fact | supported | [Weaviate, chunking](https://weaviate.io/blog/chunking-strategies-for-rag): “repeated at the beginning of the next” |
| beat, strong answer | About 500 tokens (in the lesson, 512) is a good start. Before: “a usual start”. | number | too strong, fixed | [Azure, chunk documents](https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents): “starting with a chunk size of 512 tokens”. This is the advice of one guide, not a count of what teams do. |
| picture | The guide starts with 25% overlap. | number | supported | [Azure, chunk documents](https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents): “an initial overlap of 25%”. It says that the best amount varies. |
| beat | 512 tokens are about 380 words. | number | supported | 512 ÷ 1.35, the same rule as in lesson 2. |
| beat, strong answer | Compare sizes on your own questions. | advice | supported | [Azure, chunking phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-chunking-phase): “the results vary for different document types” |
| miss | Many language models can read 80 pages. Before: “the model”, which could also mean the embedding model. | fact | too strong, fixed | [EmbeddingGemma card](https://gemma.ai/models/embeddinggemma/model-card-v1/): “Maximum input context length of 2K”. An embedding model reads much less. |
| follow-up | Keep a table with its header row, and read scanned pages with text recognition first. | advice | supported | [Azure, preparation phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-preparation-phase): “Long tables might require repeating headers in chunks” |
| beat | The model makes a list for each token, and the words around a token change it. | fact | supported | [EmbeddingGemma paper](https://arxiv.org/abs/2509.20354): “with bidirectional attention, and produce a sequence of token embeddings” |
| beat, keep | The model averages these lists into one, and then changes it more. | fact | supported | [EmbeddingGemma paper](https://arxiv.org/abs/2509.20354): “mean pooling P, which averages the token embeddings along the sequence axis to generate a single embedding” |
| beat, then | The made-up average page scores 0.71 with two topics and 0.5 with four, or 1 ÷ √n. | number | supported | Arithmetic, and `chunk-deep.test.ts`. The numbers are made up. |
| beat | With 15 other sections, the right one scores 0.38 and not 0.49, and is in the top 3 for 9 of 14 and not 13. | measured | supported | `chunk-deep.json`. Small test, random sections from other pages. All five sizes have the title “Deskly help”, also the section alone. The other sections in the ranking keep their page titles. |
| beat, picture | A whole Deskly page scores 0.53 on average, the same as its right section. | measured | supported | `search.json`: 0.526 and 0.528 for 14 questions. Each of these pages has 2 to 4 sections. |
| beat, then | Overlap gives more pieces and saves text twice. | number | supported | Arithmetic for our own cutter. |
| beat | By default, the program cuts the end of a long text, and gives an error with `truncate` set to false. | fact | supported | [Ollama API](https://github.com/ollama/ollama/blob/main/docs/api.md): “truncates the end of each input to fit within context length. Returns error if `false` and context length is exceeded. Defaults to `true`” |
| guess, beat | With 3,000 words, one more sentence at the end changes nothing. With 1,000 words, the score is 0.43 with it and 0.36 without. | measured | supported | `chunk-deep.json`. One sentence, one model. The text is the help pages without the error lists, 691 words, repeated until it is long enough. So the rule for earbuds also stands further up. The query has the prefix “task: search result”, and the long texts have no prefix. |
| beat | Of the 8 cuts of the refund page after every 12 words, 1 falls at the end of a sentence. | number | supported | `search.json`, the chunks of the set “tiny”. |
| beat | `RecursiveCharacterTextSplitter` cuts between paragraphs first, then between lines, then between words. | fact | supported | [LangChain, recursive splitter](https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter): “tries to split on them in order until the chunks are small enough. The default list is `["\n\n", "\n", " ", ""]`”. The last step, the empty text, cuts inside a word. |
| beat | LlamaIndex’s `SentenceSplitter` counts its chunk size in tokens, 1,024 by default. | number | supported | [LlamaIndex source, constants](https://github.com/run-llama/llama_index/blob/main/llama-index-core/llama_index/core/constants.py): `DEFAULT_CHUNK_SIZE = 1024  # tokens` |
| beat | Many models average the token vectors. Some take the vector of one special token instead. | fact | supported | [BGE small model card](https://huggingface.co/BAAI/bge-small-en-v1.5): “Perform pooling. In this case, cls pooling.” |
| question | On a page with 300 words on delivery and one sentence on gift wrapping, we expect the gift wrapping to be harder to find. | fact | follows from | Mean pooling: a few tokens count for little in an average of many. Not measured. |
| question | When two chunk sizes find the same number of answers, the smaller one sends fewer tokens. | advice | follows from | Arithmetic. The case is an example. |
| beat | The section alone scores 0.49 with a general title, and 0.53 with its page title. | measured | supported | `chunk-deep.json` and `search.json`. The same text and query. Only the title differs. |
| beat | By default, its chunk size counts characters. | fact | supported | The same page: “How the chunk size is measured: by number of characters.” |
| beat | `MarkdownHeaderTextSplitter` cuts at headings, and by default takes each heading out of the text and keeps it as metadata. | fact | supported | [LangChain, markdown splitter](https://docs.langchain.com/oss/python/integrations/splitters/markdown_header_metadata_splitter): “By default, `MarkdownHeaderTextSplitter` strips headers being split on from the output chunk’s content. This can be disabled by setting `strip_headers = False`.” |
| beat | LlamaIndex’s `SentenceSplitter` tries to keep sentences whole. | fact | supported | [LlamaIndex, node parsers](https://developers.llamaindex.ai/python/framework/module_guides/loading/node_parsers/modules/): “attempts to split text while respecting the boundaries of sentences” |

## 5. Hybrid search and reranking

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| keep, strong answer | A code has very little meaning, so vector search often mixes codes up. Before: “almost no meaning, so vector search mixes them up”. | fact | too strong, fixed | [Anthropic, contextual retrieval](https://www.anthropic.com/research/contextual-retrieval): “they can miss crucial exact matches” `search.json`: Vector search still finds 16 of 24 codes, and all four product codes. |
| beat | The 24 lists have very similar meanings, and scores that are close. Before: “almost equal”, “nearly the same distance”. | measured | too strong, fixed | `check_claims.mjs`: Two lists are 0.79 alike in the middle, and two normal pages 0.31. For E-781, the lists score 0.27 to 0.39. |
| picture text | The second list has other codes. Before: “Only the codes are different”. | fact | wrong, fixed | The problems and the areas differ too. |
| then | Names and part numbers can have this problem too. Before: “have this problem”. | fact | too strong, fixed | [Azure, hybrid search](https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview): “perform better with keyword search because it can identify exact matches” |
| beat, word | BM25 is the usual formula for keyword search. | fact | supported | [Elasticsearch docs](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity): “BM25 similarity (default)” |
| beat, word | A rare word counts more. | fact | supported | [Robertson 2009](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf): “this will emphasise very rare terms” |
| beat, follow-up | A keyword score has no fixed limit, so it can decide almost alone. Before: “decides almost alone”. | fact | too strong, fixed | [Azure, RRF scoring](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking): “No upper limit” `search.json`: On our test, adding the scores finds 34 of 38, the same as RRF. |
| beat, word | RRF gives each page 1 ÷ (60 + place) points from each list. | fact | supported | [Azure, RRF scoring](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking): “1/(rank + k)” |
| word | The 60 comes from the first paper, and some tools use another number. Before: only the first half. | fact | too strong, fixed | [Cormack 2009](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf): “where k = 60 was fixed during a pilot investigation” [Supabase docs](https://supabase.com/docs/guides/ai/hybrid-search): “rrf_k int = 50” |
| word | The 60 keeps one first place from deciding alone. | fact | supported | [Cormack 2009](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf): “the impact of high rankings by outlier systems”. The constant makes it smaller. |
| beat | 1.2 and 0.75 are the usual settings of BM25. | fact | supported | [Elastic, BM25](https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables): “By default, k1 has a value of 1.2 in Elasticsearch” |
| beat | Search programs cut a code in different ways. | fact | supported | [Elastic, standard tokenizer](https://www.elastic.co/docs/reference/text-analysis/analysis-standard-tokenizer): it cuts “Brown-Foxes” into “Brown” and “Foxes”. Ours keeps “E-781” as one word. |
| beat | The first paper found 60 good, and the choice not critical. | fact | supported | [Cormack 2009](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf): “but that the choice was not critical” |
| beat, picture | Codes go from 16 to 24 of 24: 8 got better and none got worse, so this is hardly luck. | measured | supported | `search.json`, `measure_reranker.py`: Exact sign test, two-sided: p = 0.008. |
| beat, picture, strong answer, drill | Plain questions go from 13 to 10 of 14, and this can be luck. Before: “plain questions get worse”. | measured | too strong, fixed | `measure_reranker.py`: 0 got better and 3 got worse. Exact sign test, two-sided: p = 0.25. For all 38 questions, 8 got better and 3 got worse, p = 0.23. |
| follow-up | 3 coins all show the same side in 1 of 4 tries, and 8 coins in 1 of 128. | number | supported | 2 × (1/2)³ and 2 × (1/2)⁸. This is the same sign test in plain words. |
| keep | Joining found every code, and plain questions may have got worse. Before: “hurt plain questions”. | measured | too strong, fixed | `search.json`: One model, 40 pages and 38 questions. |
| beat, picture | With the weight 0.5 for the keyword list, plain questions stay at 10 of 14. Vector search alone finds 13. | measured | supported | `search.json`, calculated in `hybrid-deep.data.ts`. |
| beat, word | A reranker reads the question and one page together. | fact | supported | [Sentence Transformers](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html): “possible document is passed simultaneously to transformer network” |
| beat, picture | We tried two small rerankers. With one, 3 plain questions got better, 1 got worse, and 7 codes left the first three. The other helped neither group. Before: “may repair this”. | measured | wrong, fixed | `rerank.json`: See the table under “What we measured”. [Anthropic, contextual retrieval](https://www.anthropic.com/research/contextual-retrieval) says “Reranking is better than no reranking” for its own data. |
| beat, follow-up, picture | It gets a short list. Ours has 20 pages, and the lesson says that it reads the best 20 chunks of the fused list. Real systems often use 50 to 150. Before: “the best 20 or so”. | number | too strong, fixed | [Azure, semantic ranker](https://learn.microsoft.com/en-us/azure/search/semantic-search-overview): “only the top 50 results progress to semantic ranking” [Anthropic, contextual retrieval](https://www.anthropic.com/research/contextual-retrieval): “we used the top 150” [Sentence Transformers](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html): “a set of e.g. 100 possible candidates” |
| count, beat | Counting words fails on common words, repeated words and long pieces. BM25 repairs all three. | fact | supported | [Robertson 2009](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf): “any one term’s contribution to the document score cannot exceed a saturation point” and “Some authors are simply more verbose than others”. |
| count, beat | On our pages, counting words finds 31 of 38, and BM25 32. | measured | supported | `hybrid-typed.json` (`counted`), `search.json`. Keyword search only. Equal counts keep the order of the pieces. |
| rare, beat | Points = ln(1 + (pieces without + 0.5) ÷ (pieces with + 0.5)). | fact | supported | [Lucene BM25Similarity](https://lucene.apache.org/core/9_11_0/core/org/apache/lucene/search/similarities/BM25Similarity.html): “Implemented as log(1 + (docCount - docFreq + 0.5)/(docFreq + 0.5))” |
| rare, long | k1 = 1.2 and b = 0.75. | number | supported | Same page: “BM25 with these default values: k1 = 1.2 b = 0.75” |
| rare, beat | Each new copy adds less, and the factor never reaches 2.2. | fact | supported | [Elastic](https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables): “it limits how much a single query term can affect the score of a given document”. 2.2 is k1 + 1. |
| places, beat | 60 was near the best in the first paper, and not critical. | fact | supported | [Cormack 2009](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf): “k = 60 was near-optimal, but that the choice was not critical” |
| places, beat | On our 38 questions, 0 finds 37 and 60 finds 34. | measured | supported | `search.json`, computed in `hybrid-deep.data.ts`. One small set, five values tried after the results were seen. |
| forms, typed | E781: keyword 0 of 24, vector 15, joined 15. “error 781”: keyword 2, vector 15, joined 10. | measured | supported | `hybrid-typed.json`, `measure_hybrid.mjs`. 24 code questions, embeddinggemma. |
| typed, beat | After letter and number are cut apart, keyword finds 24 of 24 in all five forms, joined 23 to 24. | measured | supported | Same file. The repair was made after the problem was seen. A bare number was not tested. |
| price-ask, then | With other words, the plain questions go from 13 (vector) to 12 (joined). | measured | supported | `hybrid-typed.json` (`other`). One new wording for each of 14 questions, written before the scores by an agent that knows the pages. |
| link | In table 1, k = 0 is the worst. | number | supported | Cormack 2009, table 1: 0 gives .2072, and 60 gives .2145. |
| exact, beats | For “Is SKU-4471 in stock?”, vector search scores the lamp pages 0.67 (the right one), 0.63 and 0.58. Only the chunks of the SKU-4471 page have the word “SKU-4471”. | measured | supported | `search.json`, ranked by `src/lib/search.ts`. One question, so it says nothing about other codes. |
| typed, beat, word | Cutting a text into words before a search is called tokenization. | fact | supported | [Elastic, anatomy of an analyzer](https://www.elastic.co/docs/manage-data/data-store/text-analysis/anatomy-of-an-analyzer): a tokenizer “breaks it up into individual tokens (usually individual words)” |
| rerank, beats | A bi-encoder reads each text alone. A cross-encoder reads the query and a chunk together and gives the pair one score. | fact | supported | [Sentence Transformers](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html): “they perform attention across the query and the document” |
| rerank, beat, picture | For 20 chunks, our two rerankers took about 0.5 and 1.3 seconds. | measured | supported | `rerank.json`: 531 ms and 1318 ms, on the processor of a laptop with four threads. |
| exact, beat, word | Keyword search looks a word up in a list of the chunks that have it, an inverted index. | fact | supported | [Lucene, index file formats](https://lucene.apache.org/core/9_11_0/core/org/apache/lucene/codecs/lucene99/package-summary.html): “it can list, for a term, the documents that contain it” |
| count, beat, word | Our search skips common words and cuts endings (stemming). A code such as E-781 stays. | fact | supported | `src/lib/search.ts`, the function `tokens`. A crude rule of our own, not a standard stemmer. |
| long, beat | E-781 is in a chunk of 54 counted words, the average is 31.6, and so it scores 2.85. | measured | supported | `search.json` with `src/lib/search.ts`: the page title counts, and common words do not. |
| rerank, beat, picture | With the slower reranker, 29 of 38, against 34 for hybrid search and 29 for vector search. | measured | supported | `rerank.json`, `search.json`. Small models only. |
| typed, beat, picture | A fused score can give one list a smaller weight. Elasticsearch has the setting. | fact | supported | [Elastic, RRF retriever](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/retrievers/rrf-retriever): “The weight that each score of this retriever's top docs will be multiplied in the RRF formula.” We did not measure a weight. |
| typed, beat | A code with a clear pattern can also be looked up directly. | advice | our own advice | The drill “router-or-rrf” tests such a rule. |

## 6. Measuring search quality

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat, strong answer | Use real questions from customers, each with its right page. | advice | supported | [Azure, preparation phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-preparation-phase): “there's a system that contains real customer questions that you can use” |
| then, strong answer | 30 to 50 questions are a good start. | number | supported | [Anthropic, evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents): “drawn from real failures is a great start”. The guide says 20 to 50. |
| then | A small test shows only large changes. | fact | supported | [Anthropic, evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents): “large effect size means small sample sizes suffice” |
| beat, word | Recall@3 is how often the right page is in the first three. With one right page, it is also called hit rate. | fact | supported | [DataTalksClub](https://datatalks.club/courses/llm-zoomcamp/04-evaluation/05-search-metrics): “each query has one correct document” [Jason Liu](https://jxnl.co/writing/2024/02/05/when-to-lgtm-at-k/): “recall is the fraction of relevant documents retrieved” |
| beat, word | MRR is the average of 1, 1/2, 1/3 and so on, and 0 when the page is not found. | fact | supported | [TREC-8 report](https://trec.nist.gov/pubs/trec8/papers/qa_report.pdf): The score is the reciprocal of the first right place. We read this page as a picture. |
| beat | Recall@3 goes from 29 to 34 of 38, and MRR from 0.66 to 0.89. | measured | supported | `search.json`: Computed again. |
| beat, picture | 8 questions got better and 3 got worse. With 11 coins, one side comes up 8 times or more in about 1 of 4 throws, so this is no proof. The four throws in the picture are made up, and one of them is that uneven. Before: “The new search wins the test. That looks ready to ship.” | measured | too strong, fixed | `measured.ts`: Exact sign test, two-sided: p = 0.23. The lesson computes it from the counts. |
| beat, picture | For 18 of 24 codes, the right page moved up to place 1. | measured | supported | `search.json`: Vector search has 6 of 24 codes at place 1, and the joined search has all 24. |
| beat, picture | The new search has the higher score when 4 or more of 10 customers ask about a code. | measured | supported | `search.json`: Computed from the two groups. With 3 of 10 it is 85% against 80%, and with 4 of 10 it is 82% against 83%. The plain group is small, so the exact point can move. |
| beat | A person still looks at some checks of the second model. | advice | our own advice | It follows from the weak spots that [Zheng 2023](https://arxiv.org/abs/2306.05685) names. |
| beat | You can find a few good examples for almost every search. | advice | our own advice | In our test, each of the two searches has questions where it is better. |
| beat | With 1 code in 10 questions, the old search has 90% and the new one 74%, so the new one looks worse. Before: “it got worse”. | measured | too strong, fixed | `search.json`: Computed from the two groups. The difference comes from 3 of 14 plain questions, and that can be luck (p = 0.25). The mix is made up. |
| question | Repair shops use the same pages and ask more about codes. Before: a factory with its own pages. | example | wrong, fixed | Results on the pages of a shop say nothing about the pages of a factory. The “wrong” option was the better answer. |
| beat, word | Faithfulness asks if every claim is backed by the pages in the prompt. | fact | supported | [Ragas 2023](https://arxiv.org/abs/2309.15217): “made in the answer can be inferred from the con” |
| beat | A second model can check many answers. | fact | supported | [Zheng 2023](https://arxiv.org/abs/2306.05685): “the same level of agreement between humans”. The paper also names weak spots, such as bias. |
| beat, strong answer | Run the tests after every change, and add real mistakes to the set. | advice | supported | [Anthropic, evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents): “run continuously to catch any drift” |
| follow-up, project | A model often writes questions with words from the page. Before: “it copies words from the page”. | fact | too strong, fixed | [Curse of Knowledge 2026](https://arxiv.org/abs/2608.25245): “yet they may contain concepts that presuppose answer-side” |
| picture | We wrote the test questions ourselves. The lesson tells the reader’s story, so it calls them “your” questions. Before: not said. | example | too strong, fixed | The lesson asks for real questions, so it must say that ours are made up. |
| beat, picture | The old search has a range of 63 to 89%, the new one 79 to 97%, and 24 of 24 gives 100 to 100%. | measured | supported | `measure-ranges.json`: 10,000 draws, seed 1. |
| beat, question | After n right results of n, up to about 3 ÷ n can still fail: about 13% for 24 of 24. Drawing again shows no luck there. | number | supported | Computed: 1 − 0.05^(1/24) = 11.7%. The exact range for 24 of 24 is 86 to 100%. |
| build | Typed as E781 the codes give 42 to 83%, and the plain questions 43 to 93%. | measured | supported | `measure-ranges.json`: the joined search, the same draws as the reader's code. |
| beat | Typed as E781, the joined search finds 15 of 24 codes. | measured | supported | `hybrid-typed.json`. |
| beat, word | Keep the system fixed, draw again from the test results, and take the middle 95%. | fact | supported | [Raschka 2022](https://sebastianraschka.com/blog/2022/confidence-intervals-for-ml.html), Method 3: “we keep the model fixed and just resample the test set” |
| beat | A range at 0% or 100% wrongly looks certain. | fact | supported | [Wikipedia](https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval): “the interval narrows to zero width (falsely implying certainty)”. It says this about the simple formula. Our draws do the same. |
| beat | A range shows nothing about other kinds of questions. | advice | our own advice | Our E781 test backs it up. |
| beat, picture | With the plain questions, 0 better and 3 worse gives 0.25. With the codes, 8 and 0 gives 0.008. | measured | supported | `search.json`: exact sign test, computed from the counts. |
| beat, picture | With one right page for each question, precision@3 is at most 1 of 3. | number | supported | Computed. The three pages of the parcel question are from `search.json`. |
| beat, picture | MRR rises from 0.49 to 1.00 for codes, and falls from 0.95 to 0.71 for plain questions. | measured | supported | `search.json`: computed from the ranks of each group. |
| beat, picture | With 1 code in 10 customers: (1 × 67 + 9 × 93) ÷ 10 = 90, and (1 × 100 + 9 × 71) ÷ 10 = 74. | measured | supported | `search.json`. The mix is made up. |
| beat, word | The results that you have stand in for all questions, and the bootstrap draws from them again, with repeats. | fact | supported | [Wikipedia, bootstrapping](https://en.wikipedia.org/wiki/Bootstrapping_(statistics)): “inference about a population from sample data (sample → population) can be modeled by resampling the sample data” |
| beat, word, case | After n right results of n, the rule of three gives 0 to 3 ÷ n as a 95% interval for the failures. It is a good estimate above 30 results. With fewer, 3 ÷ n is a little too high. | fact | supported | [Wikipedia, rule of three](https://en.wikipedia.org/wiki/Rule_of_three_(statistics)): “the interval from 0 to 3/n is a 95% confidence interval”. With 24 results it is a little high. |
| beat, picture | If 1 in 8 questions fails, 24 right in a row happen about 1 time in 25. | number | supported | Computed: (7/8)^24 = 0.0405. |
| question | 4 points of 50 questions are 2 questions. 2 changes in one direction give p = 0.5. | number | supported | Computed: 2 × (1/2)². |
| question | 19 coins always put 10 or more on one side. | number | supported | Arithmetic. |
| beat | With many questions, about 95 of 100 bootstrap intervals contain the score on all questions. With very few, fewer do. | number | supported | Computed exactly for the percentile interval at a true score of 80%: 67% with 5 questions, 95% with 38, 96% with 100. |
| beat | The bootstrap interval is too narrow with few questions or near 0% and 100%. | fact | supported | [Wikipedia, bootstrapping](https://en.wikipedia.org/wiki/Bootstrapping_(statistics)): percentile intervals "will be too narrow" with small samples. Near 100%, computed: at a true score of 90% and 38 questions, only 89% of intervals contain it. |
| beat | 8 better and 3 worse gives p = 0.23. | measured | supported | `search.json`: exact sign test. |
| question | `scipy.stats.binomtest(8, 11).pvalue` gives 0.23, and counts both sides. | fact | supported | [SciPy](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html): `alternative='two-sided'` is the default. 0.227 computed by hand, not run in SciPy. |
| question | With 5 or fewer changed questions, p is never below 0.05. A bag of 4 right and 1 wrong gives 0 of 5 in about 3 of 10,000 tests. | number | supported | Computed: 2 × (1/2)^5 = 0.0625, and 0.2^5 = 0.00032. |
| question | The made-up third search has 92% in the repair shop mix. | number | supported | Computed: 0.8 × 95 + 0.2 × 80. |
| beat | We look at the first 20 pages of each list, so the MRR of our test is MRR@20. | measured | supported | `search.ts`: 20 pages from each search. No right page stands below rank 16. |
| beat, picture | After the repair, hybrid search finds 23 of 24 codes typed as E781. | measured | supported | `hybrid-typed.json`, `splitJoined`. |
| picture | The prompt about the earbuds shows the two sentences for the model, the page and the question. A phone leaves out two sections of the page, about how the money comes back and what cannot be refunded. | example | supported | `record_model.mjs` sent the whole page. The two sections name no number of days for a return, so they do not explain “30 days”. |
| link | The sign test keeps only the direction of each change. | fact | supported | [Smucker 2007](https://ciir-publications.cs.umass.edu/pub/web/getpdf.php?id=744): “the sign test, which only retains the direction of the difference” |

## 7. Grounded answers, and the four follow-up rounds
We measured this with `scripts/record_grounded.mjs`, and `src/data/grounded.json` has the counts. `qwen3.5:2b` answered 20 questions in 13 settings, 10 times each. A pattern marked the answers, and we read each answer that the pattern could not decide. The questions, the prompts and the marks are in the script.

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat, strong answer | Look at the search first, and then at the prompt and the answer. | advice | supported | [Husain and Shankar, evaluating RAG](https://hamel.dev/blog/posts/evals-faq/how-should-i-approach-evaluating-my-rag-system.html): “debug retrieval first using IR metrics, then tackle generation quality”. They name two parts, the search and the writing. The split of the second part into prompt and answer is ours. |
| beat, case | A model can give a wrong answer with the right page in the prompt. | fact | supported | [Joren 2024](https://arxiv.org/abs/2411.06037): “hallucinate or abstain often, even with sufficient context”. For smaller models. The full paper says: “open-book QA cannot be solved by improving retrieval alone”. |
| beat | In our test, whole pages went into the prompt. | measured | supported | `scripts/record_grounded.mjs` sends the full text of each page. |
| beat, strong answer | One other text on the same topic can already make the answers worse. | fact | supported | [Chroma 2025](https://www.trychroma.com/research/context-rot): “Even a single distractor reduces performance relative to the baseline” |
| strong answer, case | Send only the right page. If the answer is now right, the other pages were in the way. | advice | our own advice | It follows from the test with and without other pages in [Chroma 2025](https://www.trychroma.com/research/context-rot). We found no guide that gives it as a step. |
| done screen | In some tests, models used the start and the end of a long prompt best. Others saw no clear effect. | fact | supported | [Liu 2023](https://arxiv.org/abs/2307.03172): “performance is often highest when relevant information occurs at the beginning or end”. [Chroma 2025](https://www.trychroma.com/research/context-rot) tested 11 places in its simple task and saw no clear effect. |
| beat, strong answer | Allow the model to say that it does not know. | advice | supported | [Claude, reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations): “Explicitly give Claude permission to admit uncertainty” |
| beat, strong answer, word | A model can also refuse questions that the pages answer. | fact | supported | [RefusalBench 2025](https://arxiv.org/abs/2510.10390): “refusing over 60% of answerable queries”. This is the extreme case in the paper, not the usual one. [Zhou 2025](https://arxiv.org/abs/2509.01476): “LLMs exhibit significant over-refusal behavior” |
| beat, strong answer | Ask for a quote or a source for each claim. | advice | supported | [Claude, reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations): “having it cite quotes and sources for each of its claims”. The guide advises to extract quotes first for long documents, above 20,000 tokens. |
| beat | A source next to an answer does not always back it up. | fact | supported | [Gao 2023](https://arxiv.org/abs/2305.14627): “even the best models lack complete citation support 50% of the time”. On one data set, with models from 2023. |
| beat | A second model can check if a source backs up a claim, but it can be wrong too. | fact | supported | [Thakur 2025](https://arxiv.org/abs/2504.15205): “LLM judges can be a reliable alternative for support assessment”. The model and a person agreed fully in 56% of the cases, on a scale with three levels. |
| case | The check compares the answer with the page, and not with the world. | fact | supported | [Ragas 2023](https://arxiv.org/abs/2309.15217): “the answer should be grounded in the given context” |
| follow-up | With 3 pages, the right one is there for 29 of 38 questions. With 20 pages, for all 38. | measured | supported | `search.json`: Vector search over sections. 20 pages have about 2,210 tokens, and 3 have about 330 (`rag-tokens.json`). |
| follow-up | The app makes the link to the source, and not the model. | advice | supported | [Claude, citations](https://platform.claude.com/docs/en/build-with-claude/citations): “citations are guaranteed to contain valid pointers to the provided documents”. There the API makes the pointer. |
| beat, picture | A small model answers 14 days for an opened keyboard, and the page says 30. | measured | supported | `grounded.json`: a real answer, with the right page and two others in the prompt and a strict rule. |
| beat, picture | Right answers with only the right page, with 2 others and with 9 others: 91, 93 and 92 of 100. | measured | supported | `grounded.json`: ten questions, 10 answers each. Each prompt had the instruction “Use the pages below.” The differences are small and can be luck. The lesson says that the total does not show harm. |
| beat, picture | With the strict instruction, the keyboard question is right in 6 of 20 answers with three pages, and in 19 of 20 with only the refund page. | measured | supported | `grounded-keyboard.json`. We read all 80 answers. An answer is right when the customer reads 30 days for their keyboard. With “Use the pages below.”, it was 13 of 20 both times, so the lesson speaks only about the prompt of the first example. It is one question. |
| beat, picture | With “Use the pages below.”, it is right in 13 of 20 answers, with three pages and with one. | measured | supported | `grounded-keyboard.json`, the same question, model and number of answers. |
| question | 40 test questions: 22 right with 9 other pages, 38 with only the right page, and none worse. | example | supported | Made up. |
| beat, picture | 63 of 100 answers are right when the question needs one step of thinking. | measured | supported | `grounded.json`: ten other questions with a yes or a no. The answer to half of them is no. |
| beat, picture | Without the right page, 85 of 100 answers make something up. With the rule, it is 40. | measured | supported | `grounded.json`: a stricter rule gives 34, and asking for the title of the page gives 33. |
| beat, picture | With the right page, the rule causes 2 wrong refusals in 200 answers. | measured | supported | `grounded.json`: a stricter rule causes 5. The lesson says that other models refuse much more. |
| beat, picture | Without the right page, the instruction alone gives 40 made-up answers of 100, with a quote asked too 61, and with words for “I don’t know” in the format 43. | measured | supported | `grounded.json`, `grounded-deep.json`. The first quote prompt allowed “I don’t know”, asked for “one short sentence” and for two lines, and did not say what to write without an answer. We changed only the last point. The cases are ten questions. |
| follow-up | 184 of 200 quotes stand on a page word for word. In 31 of them the answer is wrong. | measured | supported | `grounded.json`: 13 quotes were changed, and 3 answers had none. |
| beat | A stronger model or plainer words on the page can repair a wrong answer with only the right page. | advice | our own advice | It follows from the first test. We did not measure it. |
| question, picture | Six test questions, 20 chats with unhappy users, two questions for one page, three orders, two models. | example | supported | Made up. |
| follow-up | How far luck can move a score of 80%: about 11 points with 50 questions, and about 2 with 1,000. | number | supported | Computed: 1.96 × √(0.8 × 0.2 ÷ n). |
| follow-up | A question from a model often uses the words of the page. | fact | supported | See chapter 6. The two questions in the picture are made up. |
| follow-up | Fine-tuning is weaker at adding facts. Long prompts make answers less reliable. Some models take a million tokens. | fact | supported | See chapter 2. |
| beat | A title that the model writes as its source can be wrong or weak. | fact | supported | [Gao 2023](https://arxiv.org/abs/2305.14627): “even the best models lack complete citation support 50% of the time”. On one data set. |
| beat, question | With all 40 pages in the prompt, one question was right 4 of 5 times with its page first, 3 in the middle and 0 at the end. Before: a question about a session, 5, 0 and 0. | measured | wrong, fixed | `grounded-deep.json`, `qwen3.5:2b`. The page gave two fair answers to the old question. With a clear question, it was 5, 5 and 5. |
| beat, picture | Over 15 questions: 66, 62 and 59 of 75 right. By question, first to middle: 4 worse, 1 better. First to last: 4 worse, 4 better. | measured | supported | `grounded-deep.json`. A small test, and the lesson says that it can be luck. |
| beat, picture | All 40 pages make a prompt of about 4,900 tokens, under the window of 8,192 in this test. | measured | supported | `grounded-deep.json`: the model's own prompt count. |
| feedback | 13 coins split 12 to 1 or more in about 1 of 300 tries. | number | supported | Computed: 28 of 8,192 results of 13 throws. |
| beat | In one study, models did worst with the middle of a long prompt. | fact | supported | [Liu 2023](https://arxiv.org/abs/2307.03172): “significantly degrades when models must access relevant information in the middle of long contexts” |
| beat | Another study saw no clear effect of the place. | fact | supported | [Chroma 2025](https://www.trychroma.com/research/context-rot): 11 needle positions, on one simple task. |
| beat | Of 100 quotes, 22 stand on a page as written, and 86 without the outer quote marks. 84 pass the check, and 15 of those answers are wrong. Of the 16 rejected, 2 replies had no quote and 2 quotes were a piece of a sentence. 5 have a heading in front. | measured | supported | `grounded-deep.json`. We read all 84 passed answers. |
| beat | An assistant keeps its own rights, and code handles the actions. | advice | supported | [OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/): “Provide the application with its own API tokens for extensible functionality, and handle these functions in code rather than providing them to the model.” |
| beat, program | A line inside a page can give orders to the model. In our test, it obeyed in 1 of 20 answers, and in 0 of 20 without the line. | measured | supported | `grounded-deep.json`. [OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/): “accepts input from external sources, such as websites or files” |
| beat, picture | With the instruction “Use the pages below.” and three pages, the question about a confirmed RX-7 order is right in 1 of 10 answers. | measured | supported | `grounded.json`, `questions.step`, `late`. |
| picture | The request and the reply behind the first wrong answer. The lines of the system prompt are drawn as lines. | measured | supported | `scripts/record_grounded.mjs`, setting `threeStrict`, question `keyboard`, seed 1. The reply is `samples.keyboard`. The picture leaves out the text of the three pages, `stream`, `think`, `seed`, `num_predict`, `num_ctx` and the other fields of the reply. No search ran for this prompt: the script put the right page in, with the two pages nearest to the question. |
| beat, build | A quote passes only as whole sentences. | advice | our own advice | [Claude, citations](https://platform.claude.com/docs/en/build-with-claude/citations) cuts pages into sentences: “plain text and PDF documents are automatically chunked into sentences”. It does not say that a checker must do so. |
| beat, question | The results of the two rules, and the prices of the two errors. Before: measured results that left out wrong answers with the right page. | example | wrong, fixed | Made up. The real counts of both rules stand in a table: 40 and 34 made up of 100, 35 and 40 wrong of 200, 2 and 5 refused of 200 (`grounded.json`). These gaps can be luck. |
| link | A wrong answer can be scored worse than “I don’t know”. | advice | supported | [OpenAI 2025](https://openai.com/index/why-language-models-hallucinate/): “Penalize confident errors more than you penalize uncertainty” |

## Query rewriting

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat | A follow-up question can need the earlier messages. | fact | supported | [Elgohary and others](https://aclanthology.org/D19-1605.pdf): “the question “What was he like in that episode?” cannot be understood without knowing what “he” and “that episode” refer to” |
| beat, picture | With the last message as the query, the right page is at rank 1 for 2 of 16 paired chats, and in the top 3 for 10. | measured | supported | `chat-search.json`. We wrote these chats after a first test, for this case. |
| beat, picture | With the whole chat, rank 1 for 15 of 16. With a change of topic, 2 of 8, against 8 of 8 for the last message. | measured | supported | `chat-search.json`. [Mo and others](https://arxiv.org/abs/2306.02553): “Simply leveraging all the historical queries will inevitably inject irrelevant information into the expanded query” |
| beat | Query rewriting is one more call to a model, and it adds latency. | fact | supported | [NVIDIA RAG Blueprint](https://docs.nvidia.com/rag/2.6.0/multiturn.html): “Query rewriting makes an additional LLM call to decontextualize the incoming question”, “Adds latency” |
| beat | The first message goes to the search as it is. Later ones are rewritten with the chat. | fact | supported | [Cloudflare AI Search](https://developers.cloudflare.com/ai-search/configuration/retrieval/query-rewriting/): “The first message is always used as-is.” |
| beat | A model writes a standalone question first, and the search uses it. | fact | supported | [LlamaIndex](https://developers.llamaindex.ai/python/examples/chat_engine/chat_engine_condense_question/): “first generate a standalone question from conversation context and last message, then query the query engine with the condensed question” |
| beat, picture | The rewrite puts the right page at rank 1 for 12 of 16 paired chats, and 8 of 8 with a change of topic. | measured | supported | `chat-search.json` |
| beat, picture | In the first set, 4 of 35 rewrites were bad at temperature 0, and 8 to 13 at 0.7. | measured | supported | `chat-rewrite.json`. One reader marked them. In the second set it was 4 of 16, against 5 to 8. |
| beat | A rewrite should keep the meaning, so use temperature 0. | advice | follows from | At 0 the model takes the likeliest token, and the measurement above. |
| beat, picture | Without the instruction to copy, the model once added words to a complete question. At 0.7 it once swapped E-357 for SKU-4471. | measured | supported | `chat-rewrite.json` |
| beat, picture | Without the instruction to copy, the right page was at rank 1 in 15 of 16 paired chats, not 12. | measured | supported | `chat-search.json`, `noCopyRule`. Too few chats to choose the prompt. |
| beat, picture | With hybrid search, it was 13 of 16, and not 12. | measured | supported | `chat-search.json`, `noCopyRule`, `joined`. |
| beat, picture | With the whole chat about the lamp, the first three pages of vector search were lamps, and the page about countries was at rank 5. | measured | supported | `chat-search.json`, example `T01` |
| question | A model can get the search as a tool, and then it writes the query itself. | fact | supported | [Claude, how tool use works](https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works): “Claude determines when and how to call them”, “a JSON object of arguments”. [LangChain, retrieval](https://docs.langchain.com/oss/python/langchain/retrieval): “decides **when** and **how** to retrieve information” |
| beat, picture | A check of the codes catches the swapped code, and misses a follow-up question with no code. | measured | supported | `chat-rewrite.json`, and the tests of the build step |
| beat, picture | A word rule missed 4 of 16 follow-up questions. One rewrite read about 140 tokens and wrote about 10. | measured | supported | `chat-rewrite.json` |
| beat, picture | Our test chats had three messages, and all went into the prompt. | measured | supported | `scripts/measure_chat.py` |
| beat | With fusion, the last message got 4 of 16, and the whole chat and the rewrite stayed as they were. | measured | supported | `chat-search.json`, `joined` |
| beat, picture | In the top 3 of hybrid search, the whole chat finds 16 of 16 paired chats and 7 of 8 with a change of topic. The rewrite finds 14 and 8. | measured | supported | `chat-search.json`, `joined`, `three`. |
| beat | Send the last few messages, and rewrite every later message. | advice | our own advice | A choice. Test it on your own chats. |

## 8. Vector indexes and access control

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat, picture | Comparing everything takes about ten times longer with ten times the pieces. | measured | supported | `scale.json`. [HNSW 2016](https://arxiv.org/abs/1603.09320): “the complexity of the naïve approach scales linearly with the number of stored elements” |
| picture | 10 million pieces would take about 3.8 seconds. | number | supported | Computed from 200,000 pieces, and the picture says that we did not measure it. |
| beat, picture | HNSW starts on a layer with few pieces and long links, and goes one layer down from the same piece. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “the search starts from the upper layer which has only the longest links”, “restarts from the element which was the local minimum in the previous layer” |
| beat | On an upper layer, it goes to the closest neighbour until no neighbour is closer. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “greedily traverses through the elements from the upper layer until a local minimum is reached”. There, the list has room for one piece. |
| beat | On the lowest layer, it keeps a list of candidates, until all their neighbours are compared. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “a dynamic list W of ef closest found elements”, “until the neighborhood of every element from the list is evaluated” |
| beat | The start is always the same piece. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “the enter point is a fixed parameter” |
| beat | A new piece gets linked to the pieces closest to it. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “connecting them to the M closest neighbors”. The paper also has a rule that picks neighbours in different directions. The second half of the lesson uses it. |
| beat | Chance decides which pieces stand on an upper layer too. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “an integer maximum layer l is randomly selected with an exponentially decaying probability distribution” |
| beat | More pieces mean more layers. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “a logarithmic scaling of the expected number of layers in the structure” |
| beat, picture | On a made-up map with 84 points, the walk compares 33 points without the upper layer and 15 with it. A list of three compares 12 points on the lower layer, and a list of six compares 18. | example | supported | `walk-map.ts` runs algorithm 2 of the paper. Each point has links to its three closest, and chance picks the upper layer. No link was changed by hand. We chose a map on which the short list misses a close piece. |
| beat, strong answer | An index can miss some of the closest pieces. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “trades some recall for speed” |
| beat, strong answer | Compare the index with the exact search on the same questions. | advice | supported | [pgvector README](https://github.com/pgvector/pgvector): “Monitor recall by comparing results from approximate search with exact search” |
| beat, picture | A longer list finds more and takes longer. | measured | supported | `scale.json`. [pgvector README](https://github.com/pgvector/pgvector): “A higher value provides better recall at the cost of speed” |
| beat | In a shared index, a page of one customer can come up for another. | fact | supported | [OWASP](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/): “embeddings from one group might be inadvertently retrieved in response to queries from another group” |
| beat | A rule in the prompt does not protect a text that is in the prompt. | fact | supported | [Azure, multitenant RAG](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/secure-multitenant-rag): “Only data that the user is authorized to access should be used as grounding data”. The page gives the rule, not a test of a prompt. |
| beat, strong answer | The app takes the customer from the login. | advice | supported | [Azure, multitenant RAG](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/secure-multitenant-rag): “derives the tenant context and authorization rules from the authenticated request” |
| beat, picture, question | A filter after the search leaves few results. | measured | supported | `scale.json`. [Azure, vector filters](https://learn.microsoft.com/en-us/azure/search/vector-search-filters): “it might not return enough matching documents”. [AWS on pgvector](https://aws.amazon.com/blogs/database/supercharging-vector-search-performance-and-relevance-with-pgvector-0-8-0-on-amazon-aurora-postgresql/): “if only 10% of your data matched the filter, you’d get roughly four usable results” |
| follow-up | pgvector 1.0 goes on through the index, up to a limit, when a filter leaves too few results. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “pgvector 1.0 enables iterative index scans by default for HNSW” |
| beat | Of ten results, a shop with 1% of the pieces keeps 0.1 on average. | number | supported | 1% of 10. Our test in `scale.json` gave 0.11, and nothing at all for 448 of 500 questions. |
| beat | A filter before the search gives all ten. | measured | supported | `scale.json`: For a customer whose pieces are all compared. [Azure, vector filters](https://learn.microsoft.com/en-us/azure/search/vector-search-filters): “Prefiltering guarantees that k results are returned if they exist in the index” |
| beat, strong answer | The index does not notice a deleted page by itself. | fact | supported | [Azure, changed and deleted files](https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted): “An indexer doesn't track object deletion in data sources” |
| beat | A changed page gets new pieces and numbers, and a deleted one loses them. | fact | supported | [Amazon Bedrock, sync](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-data-source-sync-ingest.html): “The document is removed from the vector store” |
| beat, strong answer | Compare the list of pages with the index every night. | advice | our own advice | Several blogs say it. We found no strong source, and the right rhythm depends on the data. |
| after the question, case | A copy of the rights in the index can be old too. | fact | supported | [AWS, access control for RAG](https://aws.amazon.com/blogs/machine-learning/rethinking-access-control-for-rag-with-amazon-quick-and-amazon-bedrock/): “are a snapshot in time from when the last sync ran” |
| beat, strong answer | A reranker needs a measurement before you add it. | measured | supported | `rerank.json`: No reranker helped both groups. |
| more, case | A customer with few pieces needs no index. | advice | supported | [Elastic, kNN](https://www.elastic.co/docs/solutions/search/vector/knn): exact search “is best for small datasets, pre-filtered subsets” |
| beat | A fast index usually stays in memory. | fact | supported | [FAISS guidelines](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index): “all Faiss indexes are stored in RAM” |
| beat, question | A vector takes numbers × 4 bytes, and its links M × 2 × 4 bytes. | number | supported | [FAISS guidelines](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index): “The memory usage is (d * 4 + M * 2 * 4) bytes per vector” |
| beat | A common setting for the links is 16. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “the max number of connections per layer (16 by default)” |
| beat | The lowest layer keeps up to twice as many links. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “2∙M is a good choice for Mmax0” |
| beat | A number can also be stored in 2 bytes. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “Each half vector takes `2 * dimensions + 8` bytes of storage” |
| beat | With 2 bytes, the search can get a little less exact. | fact | supported | [Pinecone](https://www.pinecone.io/learn/series/faiss/hnsw/): “Quantization (half precision, scalar, product, or binary) shrinks any of these, usually at some cost in recall” |
| after the question | For 200,000 pieces of 1,024 numbers, the formula says 0.845 GB and the file has 0.848 GB. | measured | supported | `scale-walk.json` |
| beat, question, build | On one layer of 58 pieces with 4 links, the walk found the closest piece in 24 of 100 walks, with room for 10 in 68, with the link rule in 95. | measured | supported | `scale-walk.json`. A small test: one layer, not HNSW. |
| beat | The 96 links that the 24 code lists choose stay among the lists, and 83 of 100 walks from there to a piece outside end in a list. | measured | supported | `scale-walk.json`. A small test. |
| beat, question | A link is kept only if the candidate is closer to the new piece than to every piece already linked. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “creates a connection to a candidate only if it is closer to the base (inserted) element compared to any of the already connected candidates” |
| link | A walk stops early at a piece with no closer neighbour. | fact | supported | [Pinecone](https://www.pinecone.io/learn/series/faiss/hnsw/): “This is a local minimum and acts as our stopping condition” |
| beat, question | A small collection needs no index: exact search misses nothing. | advice | supported | `scale.json`: 6.9 ms for one query on 20,000 pieces, on one core. [pgvector README](https://github.com/pgvector/pgvector): “By default, pgvector performs exact nearest neighbor search, which provides perfect recall.” Where “small” ends depends on the machine and the time that is allowed. |
| beat | pgvector adds vector search to Postgres and has HNSW, and Qdrant is a vector database with HNSW. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “An HNSW index creates a multilayer graph.” [Qdrant, indexing](https://qdrant.tech/documentation/manage-data/indexing/): “Qdrant solves this problem by extending the HNSW graph”. |
| beat | pgvector takes m = 16 by default. More links give better recall and need more memory. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “the max number of connections per layer (16 by default)”. [Qdrant, indexing](https://qdrant.tech/documentation/manage-data/indexing/): “Larger the value - more accurate the search, more space required.” |
| beat, picture | efConstruction is 64 by default in pgvector. A higher value gives better recall and a slower build. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “A higher value of `ef_construction` provides better recall at the cost of index build time / insert speed.” |
| beat, picture | efSearch is 40 by default in pgvector. A higher value gives better recall and a slower query. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “the size of the dynamic candidate list for search (40 by default)”, “better recall at the cost of speed”. |
| question | efSearch is the length of the candidate list, not the number of results. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320), algorithm 5: “return K nearest elements from W to q”. W is the list of length ef. |
| beat, picture | Qdrant compares all matching pieces when they are few, and else walks the index and skips the others. | fact | supported | [Qdrant, filtered search](https://qdrant.tech/documentation/search-design/vector-search-filtering/): “Qdrant scores each match directly and returns exact results”, “Qdrant searches the filterable HNSW graph and skips points that fail the filter.” |
| after the question | The upper layers hold few pieces. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320): “randomly selected with an exponentially decaying probability distribution”. That removing them saves little memory follows from this. |
| beat | The recall of an index is the share of the true nearest pieces that it finds. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector): “Monitor recall by comparing results from approximate search with exact search.” |
| beat | A new piece finds its closest ones with a walk through the pieces that are already there. | fact | supported | [HNSW 2016](https://arxiv.org/abs/1603.09320), algorithm 1: the insertion searches each layer with `SEARCH-LAYER` before it connects the new element. |
| beat | With vectors of hundreds of numbers, one study found little gain from the upper layers. | fact | supported | [Down with the Hierarchy](https://arxiv.org/abs/2412.01940): “latency and recall performance essentially identical to the original algorithm but with less memory overhead”. One study, so the lesson says “one study”. |
| question | efSearch should be at least the number of results that the search asks for. | advice | supported | [hnswlib, parameters](https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md): “ef cannot be set lower than the number of queried nearest neighbors k”. With its default scan, pgvector 1.0 can go on, so the lesson gives this as advice. |
| beat | pgvector checks a `WHERE` condition after the index scan. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector), Filtering: “With approximate indexes, filtering is applied after the index is scanned.” (0.8 text) |
| beat, follow-up | From 1.0, a filtered HNSW search scans on, up to 20,000 rows by default. | fact | supported | [pgvector changelog](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md), 1.0.0: “Enabled iterative index scans by default for HNSW”. [pgvector README](https://github.com/pgvector/pgvector): “hnsw.max_scan_tuples (20,000 by default)”, and the number is approximate. |
| beat | A normal index on the tenant column can give a fast exact search for a small tenant, and HNSW can work better for a large one. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector), Filtering: “A good place to start is creating an index on the filter column”, “Exact indexes work well for conditions that match a low percentage of rows. Otherwise, approximate indexes can work better.” |
| beat | With a very strict filter, a walk can miss many pieces. | measured | supported | `scale.json`: 2.7 of 10 for a tenant with 1%, with the filter during the walk. |
| beat, picture | Qdrant should get an index on the tenant field before the data goes in. | fact | supported | [Qdrant, filtered search](https://qdrant.tech/documentation/search-design/vector-search-filtering/): “Create payload indexes before you ingest data.” |
| beat | Some tools store a number in 1 byte or in 1 bit. | fact | supported | [Qdrant, capacity planning](https://qdrant.tech/documentation/operations/capacity-planning/): “uint8 = 1 byte”. [pgvector README](https://github.com/pgvector/pgvector): binary quantization with the `bit` type. |
| beat, picture | A database needs more memory than numbers and links, so build a small index and measure it. | advice | our own advice | Our count leaves out the rows and other parts of a database. It matches a FAISS file, not a database. |
| more | IVF builds faster and uses less memory than HNSW, with a worse balance of speed and recall. | fact | supported | [pgvector README](https://github.com/pgvector/pgvector), IVFFlat: “faster build times and uses less memory than HNSW, but has lower query performance (in terms of speed-recall tradeoff)”. |

## The follow-up rounds of `embed`, `chunk`, `hybrid` and `scale`

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| embed 1 | One vector takes 3,080 bytes, and 200,000 take about 0.6 GB. | number | supported | [pgvector README](https://github.com/pgvector/pgvector): “Each vector takes `4 * dimensions + 8` bytes of storage”. An index needs more. |
| embed 2 | Build a second set of vectors, test it, and then switch. | advice | our own advice | A usual way to change any system. Search engines have a name that you can point to another index ([Azure, alias](https://learn.microsoft.com/en-us/azure/search/search-how-to-alias)). |
| embed 3 | A score is not a percentage, and a limit comes from a test. | advice | supported | `search.json` for the scores. [Azure, retrieval phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-information-retrieval) says it about rerankers: “Use them for ordering, not for thresholding” |
| chunk 1 | A PDF table can lose its header row. Repeat it on each part. | advice | supported | [Azure, chunking phase](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-chunking-phase): “Reformat tables so that they're more easily processed”. The repeated header is our own advice. |
| chunk 1 | A PDF has no real table inside. | fact | too strong, fixed | Some PDFs have marks for a table. Now: “Most PDFs have no real table inside”. |
| chunk 2 | Start with 10 to 25 percent overlap. With half, there are about twice as many pieces. | number | supported | [Azure, chunk documents](https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents): “an initial overlap of 25%”, and 10 to 15% on the same page. |
| chunk 2 | More overlap helped the search with one model in a study, and not with another. | number | supported | [Chroma, evaluating chunking](https://www.trychroma.com/research/evaluating-chunking): with a token splitter and half overlap, recall went from 77.1 to 82.4 with `all-MiniLM-L6-v2`, and from 89.2 to 88.6 with the larger model. |
| chunk 3 | Search with small pieces, and send the larger section. | advice | supported | [Amazon Bedrock, chunking](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-chunking.html): “replaces them with broader parent chunks” |
| hybrid 1 | Added scores and RRF find the same number in our test, and still the scales don’t fit. | measured | supported | `search.json`. [Azure, RRF scoring](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking): “BM25 algorithm No upper limit. vector search @search.score HNSW algorithm” with the range “0.333 - 1.00 (Cosine)” |
| hybrid 2 | A reranker can prepare nothing, because it reads question and page together. | fact | supported | [Sentence Transformers](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html): “Scoring thousands or millions of (query, document)-pairs would be rather slow” |
| hybrid 3 | 3 of 14 can be luck. | measured | supported | See chapter 5. |
| scale 2 | For a small customer, comparing all pieces is exact and fast. | measured | supported | `scale.json`. [pgvector README](https://github.com/pgvector/pgvector): “Exact indexes work well for conditions that match a low percentage of rows” |
| scale 3 | Saved answers can still quote a deleted page. | fact | supported | [Redis LangCache](https://redis.io/docs/latest/develop/ai/langcache/): “returns the cached response instantly”. That a deleted page stays there follows from how a cache works. |

## Tokens and tokenization

The first lesson of the chapter “LLM internals”. Checked on 27 December 2026.

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat | A model only calculates, so text must become numbers. | fact | supported | [Hugging Face course, tokenizers](https://huggingface.co/learn/llm-course/chapter2/4): “Models can only process numbers, so tokenizers need to convert our text inputs to numerical data.” |
| beat, word | A model has a fixed list of tokens, its vocabulary, and each token has an ID. | fact | supported | [Hugging Face course, tokenizers](https://huggingface.co/learn/llm-course/chapter2/4): “Each word gets assigned an ID”. [OpenAI, key concepts](https://developers.openai.com/api/docs/concepts): “Models process text in chunks called tokens.” |
| beat, question | The sizes of the lists, the token IDs, and how “LAMP”, “lamp”, “Lamp”, “earbudz”, “hydrochlorothiazide” and “10000” are cut, with and without a space before them. | measured | supported | `tokens.json`. The sizes count the entries, and not the highest ID. |
| beat | The tokens give back the exact text, so each space belongs to a token. | fact | supported | [SentencePiece README](https://github.com/google/sentencepiece): “detokenization is a simple, lossless string join operation” |
| beat | Turning text into IDs is encoding, and the way back is decoding. | fact | supported | [Hugging Face course, tokenizers](https://huggingface.co/learn/llm-course/chapter2/4): “Translating text to numbers is known as _encoding_.” and “is going the other way around: from vocabulary indices, we want to get a string” |
| beat, question | A list of rare words, here 16 medicine names, needs more tokens for each character than plain help pages. | measured | supported | `tokens.json`: `names` and `kinds`. None of the names is one token. |
| beat | Our tokenizer cuts every digit apart before any merge. `cl100k_base` cuts them in groups of up to 3. | fact | supported | The tokenizer files: Qwen3.5 splits with `\p{N}`, and [tiktoken](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py) with `\p{N}{1,3}+`. |
| beat | Our help pages about error codes need more tokens for each character than the plain pages. | measured | supported | `tokens.json`: `kinds`. We did not take the causes apart. |
| beat | A byte is the unit in which a computer stores text, and many tokenizers start from bytes. | fact | supported | [GPT-2 paper](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf): “byte-level version of BPE” |
| beat | A token that starts a word usually carries the space before it. | fact | supported | [OpenAI, key concepts](https://developers.openai.com/api/docs/concepts): “the first token of each word typically starts with a space character” |
| beat | A list of whole words has to be very large, and a word outside it becomes “unknown”. | fact | supported | [Hugging Face tokenizers, components](https://huggingface.co/docs/tokenizers/main/en/components): “it requires extremely large vocabularies for a good coverage”. [HF course, BPE](https://huggingface.co/learn/llm-course/chapter6/5): “that character will be converted to the unknown token” |
| beat | BPE builds tokens between words and characters. | fact | supported | [GPT-2 paper](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf): “a practical middle ground” |
| beat, build | BPE counts pairs, joins the most frequent one, repeats, and runs the same merges on new words in their order. | fact | supported | [Sennrich and others](https://arxiv.org/abs/1508.07909): “iteratively replaces the most frequent pair of bytes in a sequence with a single, unused byte”, “apply the learned operations to merge the characters into larger, known symbols” |
| beat | The list can be as large as you want: each merge adds one entry. | fact | supported | [Sennrich and others](https://arxiv.org/abs/1508.07909): “plus the number of merge operations” |
| beat | Translation programs with lists of words could not translate other words, and BPE came into use there in 2015. | fact | supported | [Sennrich and others](https://arxiv.org/abs/1508.07909): “word-level models are unable to translate or generate unseen words” |
| beat | tiktoken is for OpenAI's models. | fact | supported | [tiktoken README](https://github.com/openai/tiktoken): “tokeniser for use with OpenAI's models” |
| beat | Many open models use the library Hugging Face tokenizers. | fact | follows from | `scripts/measure_tokens.py` loads the tokenizer of Qwen3.5 with it. [README](https://github.com/huggingface/tokenizers): “on all languages, all models”. We did not count models. |
| beat | Llama 2 uses SentencePiece, starts from characters, and uses bytes for the others. | fact | supported | [Llama 2 paper](https://arxiv.org/abs/2307.09288): “using the implementation from SentencePiece”, “use bytes to decompose unknown UTF-8 characters” |
| beat | For Claude and Gemini, the API can count the tokens of a request. | fact | supported | [Claude, token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting): “The token count is an **estimate**.” [Gemini, tokens](https://ai.google.dev/gemini-api/docs/tokens): “Make this call before sending input” |
| beat | The reply of an API says how many tokens went in and came out. | fact | supported | [Gemini, tokens](https://ai.google.dev/gemini-api/docs/tokens): “on the interaction response” |
| beat | A character takes 1 to 4 bytes in UTF-8. | fact | supported | [RFC 3629](https://www.rfc-editor.org/rfc/rfc3629): “encoded using sequences of 1 to 4 octets” |
| beat | Many tokenizers start BPE from the 256 bytes. | fact | supported | [GPT-2 paper](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf): “only requires a base vocabulary of size 256” |
| beat, guess, question | The Hindi refund page needs many more tokens, and the factor depends on the tokenizer. So does the factor for a text that people translated. | measured | supported | `tokens.json`: `refund` and `udhr`. [Petrov and others](https://arxiv.org/abs/2305.15425) found the same kind of gap. |
| beat, follow-up | The bytes alone would give 2.8 times as many tokens. The merges of each tokenizer make that higher or lower. | measured | follows from | `tokens.json`: the bytes, the tokens and the entries with a whole Hindi letter. |
| beat | The older list has few entries with a Hindi letter. Likely, its text had little Hindi. | fact | follows from | The number is in `tokens.json`. The cause is a guess: [Ahia and others](https://arxiv.org/abs/2305.13707) write “We hypothesize that this disparity is due to training data imbalance”. |
| beat | A rule of tokens for each word was made for English. | fact | supported | [OpenAI, key concepts](https://developers.openai.com/api/docs/concepts): “1 token is approximately 4 characters or 0.75 words for English text” |
| beat | In training, a model can learn that two forms of a word mean the same. Your code can't. | fact | follows from | The model learns from text that has both forms. We did not test it. |
| beat, follow-up | An ID does not say which letters its token has, and that is one reason why a model counts letters badly. | fact | supported | [Edman and others](https://arxiv.org/abs/2409.15452): “LLMs lack direct access to the characters composing their tokens”. [Fu and others](https://arxiv.org/abs/2412.18626): “models are capable of recognizing the letters but not counting them” |
| beat, follow-up | A model can still spell, because it learns part of that in training. | fact | supported | [Itzhak and Levy](https://arxiv.org/abs/2108.11193): “models learn the internal character composition of whole word and subword tokens to a surprising extent” |
| follow-up | With the number only, 11 of 40 counts were right. With the letters first, 36. | measured | supported | `tokens.json`: `model.letters` |
| beat, word | A chat becomes one row of tokens with marks, and models use different marks. | fact | supported | [Hugging Face, chat templates](https://huggingface.co/docs/transformers/main/en/chat_templating): “get converted to a token sequence, often with control tokens”, “different models may use different formats or control tokens” |
| picture | Zephyr 7B marks a chat with `<\|system\|>`, `<\|user\|>`, `<\|assistant\|>` and `</s>`. | fact | supported | [Hugging Face, chat templates](https://huggingface.co/docs/transformers/main/en/chat_templating): the decoded prompt of zephyr-7b-beta has these marks. |
| beat | The counts of our short chat, and of the chat with typed marks. | measured | supported | `tokens.json`: `chat`. The tokenizer gives 43 with special tokens and 52 as plain text. **The count of the model itself is not recorded yet**: see below. |
| beat | A typed system message with real marks can steer the model. | fact | follows from | It has the same token IDs. [tiktoken, core.py](https://github.com/openai/tiktoken/blob/main/tiktoken/core.py): “they can be used to trick a model”. We counted tokens, and did not test what the model then does. |
| beat | Some libraries raise an error for special tokens in a text, and others make them. | fact | supported | [tiktoken, core.py](https://github.com/openai/tiktoken/blob/main/tiktoken/core.py): “by default, encode will raise an error”. [Transformers](https://github.com/huggingface/transformers/blob/main/src/transformers/tokenization_utils_base.py): “The default behavior is to not split special tokens.” |
| beat | With an API, you send the messages separately, and the provider joins them. | fact | follows from | [Claude Messages API](https://platform.claude.com/docs/en/build-with-claude/working-with-messages): you send a list of messages, and not one text. |
| beat | The usual way joins all texts first, and then encodes them. | fact | supported | [Hugging Face, chat templates](https://huggingface.co/docs/transformers/main/en/chat_templating): “get converted to a token sequence, often with control tokens”, and the row above on the default. |
| beat | Encode typed text alone as plain text, add your own marks as IDs, and check the IDs again. | advice | our own advice | It follows from the counts. We did not run it against a model. |
| beat, question | 12 of the 26 added tokens of our tokenizer still become one token as plain text, for example `<think>` and `<tool_response>`. | measured | supported | `tokens.json`: `chat.passing`. They are the tokens that the tokenizer file does not flag as special. |
| question | A larger vocabulary does not mean fewer tokens for your language. | measured | supported | `tokens.json`: the list of Qwen3.5 is larger than `o200k_base`, and needs more tokens for the Hindi page. |
| interview | Count with the tokenizer of your model, on your own text. | advice | our own advice | It follows from the counts above. |

Conditions of these measurements:
- The Hindi refund page was translated by an AI. No native speaker has checked it. The control is the Universal Declaration of Human Rights in English and Hindi, which people translated ([the files](https://github.com/eric-muller/udhr)).
- The letter counts are from `qwen3.5:2b` (id `dfaf2605162e`) on Ollama 0.40.23, with thinking off, temperature 0, seed 1, top_k 0, top_p 1 and no system prompt, on 40 words with 1 to 4 of the letter, 10 of each. They say nothing about larger models.
- The count with typed marks is from the same model and program, with our system prompt. It is one test, with one message. The tokenizer alone gives the same count.

## How LLMs are trained

The third lesson of “LLM internals”. It covers pretraining only. Checked on 27 December 2026. The quotes were found again in the downloaded files.

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| beat | A new model has random parameters and writes noise. | measured | supported | `training.json`: `transformer[0].before`. |
| beat | Pretraining is guessing the next token in a large text. | fact | supported | [Llama 3 report](https://arxiv.org/abs/2407.21783): “pre-training a large language model (LLM) on the resulting data to perform next-token prediction”. [Google glossary](https://developers.google.com/machine-learning/glossary): “The initial training of a model on a large dataset.” |
| beat | Nobody writes answers: the text is its own answer. | fact | supported | [SLP3 chapter 7](https://web.stanford.edu/~jurafsky/slp3/7.pdf): “the natural sequence of words is its own supervision” |
| beat | The loss is −ln of the probability of the right token, the cross-entropy loss. | fact | supported | [SLP3 chapter 7](https://web.stanford.edu/~jurafsky/slp3/7.pdf): “determined by the probability the model assigns to the correct next token” |
| beat | A step goes against the gradient, and a rate that is too large overshoots. | fact | supported | [SLP3 chapter 4](https://web.stanford.edu/~jurafsky/slp3/4.pdf): “moving w in the reverse direction from the slope”, “take steps that are too large” |
| beat | A step changes the parameters that played a part. | measured | follows from | In the table, one step changes one row. In a transformer, one batch moves most of them. |
| beat | A large change can fit one guess and ruin others. | measured | supported | `training.json`: `hand.rates` and `build.rates`. |
| beat | The loss of our small transformer on its training text fell from 6.0 to 1.8, and its text got words and lines. | measured | supported | `training.json`: `transformer`, seed 1. The texts are the first of 8 samples, not chosen. |
| guess | With little text, the validation loss falls, then rises above a blind guess. | measured | supported | `training.json`: `little`. 3 choices of 3 kept-aside help pages, 3 starts each, plus one run from zeros. It was run with the table only. |
| beat | Stop when the validation loss rises, or use more text. | advice | supported | [SLP3 chapter 4](https://web.stanford.edu/~jurafsky/slp3/4.pdf): “when the loss starts going up on a held-out set”. [Google glossary](https://developers.google.com/machine-learning/glossary): “Training on a large and diverse training set can also reduce overfitting.” |
| beat | The validation loss is measured on text that is kept aside. | fact | supported | [Llama 3 report](https://arxiv.org/abs/2407.21783): “a held-out validation set” |
| beat | A base model continues a text, and is not yet an assistant. | fact | follows from | It is trained to guess the next token. [Google glossary](https://developers.google.com/machine-learning/glossary): “can serve as the starting point for fine-tuning”. We ran no base model. |
| beat | Llama 3.1: the pretraining data ends in December 2023. | fact | supported | [Llama 3.1 model card](https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/MODEL_CARD.md): “cutoff of December 2023” |
| word | Real cut-off dates can differ by source. | fact | supported | [Cheng and others](https://arxiv.org/abs/2403.12958): “effective cutoffs often drastically differ from reported cutoffs” |
| beat | With 1 token before, 13% of the places of a new text were never seen, and with 4, 86%. | measured | supported | `training.json`: `build.never_seen`. The lesson `docs` is kept aside. |
| beat | Back-off gives unseen groups a count from a shorter group. | fact | supported | [SLP3 chapter 3](https://web.stanford.edu/~jurafsky/slp3/3.pdf), on smoothing and back-off |
| beat | Counting with back-off (Witten-Bell, up to 2 tokens before) has a smaller loss than our small transformer, and more tokens before did not lower it. | measured | supported | `training.json`: `build.backoff` 3.30, `build.longer_backoff` (3 and 4 tokens before), and the lowest of `transformer[0]` 3.38. The lowest was chosen by looking at the kept-aside text, so it is a little too good. |
| beat | A new sentence differs from the training sentences, and shared parameters can learn from similar ones. | fact | supported, as their claim | [Bengio and others](https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf): “likely to be different from all the word sequences seen during training”, “semantically neighboring sentences”. We did not test it. |
| beat | Backpropagation gives each parameter its gradient. | fact | supported | [Deep Learning, chapter 6](https://www.deeplearningbook.org/contents/mlp.html): “flow backward through the network in order to compute the gradient” |
| beat | Real training uses batches. | fact | supported | [SLP3 chapter 7](https://web.stanford.edu/~jurafsky/slp3/7.pdf): “batch size of 3.2 million tokens” |
| beat | PyTorch computes the gradients, and Transformers has a training loop. | fact | supported | [PyTorch tutorial](https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html): “torch.autograd”. [Transformers docs](https://github.com/huggingface/transformers/blob/main/docs/source/en/trainer.md): “complete training and evaluation loop” |
| beat | DeepSeek-V3: 14.8 trillion tokens, 671 billion parameters, 2,048 H800 GPUs, less than two months. | number | supported | [DeepSeek-V3 report](https://arxiv.org/abs/2412.19437): “14.8 trillion diverse and high-quality tokens”, “671B”, “2048 H800 GPUs”, “less than two months” |
| beat | A rare large pretraining, but the same ideas when you fine-tune. | advice | our own advice | It follows from how fine-tuning trains. |
| then | On the table, rate 0.3 reached a lower loss than rate 1 over 5 epochs. | measured | supported | `training.json`: `build.longer`. One start. |

Conditions of these measurements:
- All numbers are in `src/data/training.json`. Make it with `scripts/measure_training.py`. `public/data/tiny_text.json` is the text of the build. It stays fixed. `--text` cuts it again from the thoughts of the ten lessons of chapter 1 and the help pages that are not error lists.
- The text is our own, about 47,000 tokens in one style, with 387 tokens in the vocabulary. The lesson `docs` and 3 help pages are kept aside. The lessons repeat their own phrases, which helps the counts.
- The small transformer is the program that the lesson offers for your own computer: 2 layers, 4 heads, 154,115 parameters, AdamW, 1,500 steps of 32 windows of 64 tokens, on a CPU. `--train` runs it 3 times. Another PyTorch version or machine can give slightly other numbers.
- The guess on overfitting uses a tokenizer for each choice of 13 pages (about 300 tokens). The other numbers use the 387 tokens. So the two blind guesses differ: 5.7 and 6.0.
- We did not run a base model, a larger model or a phone.

## Drills and projects

| Where | Claim | Kind | Verdict | Evidence |
|---|---|---|---|---|
| two-models | The distances between two models mean nothing. | fact | supported | [Gemini embeddings](https://aistudio.google.com/docs/embeddings): “directly compare embeddings generated by one model with embeddings generated by” |
| size-and-cost | 1 million × 768 × 4 bytes is about 3.1 GB, and the index and the text need more. | number | supported | [pgvector README](https://github.com/pgvector/pgvector): “Each vector takes `4 * dimensions + 8` bytes of storage” |
| size-and-cost | 1,650 million tokens a month, and 27% less with two pieces. | number | supported | Computed again. The price is named as an example. |
| router-or-rrf | The rule finds 37 of 38, and RRF 34. | measured | supported | `search.json`: Computed again. |
| router-or-rrf | The rule can fail on mixed questions. Before: “it fails”. | fact | too strong, fixed | We did not measure mixed questions. |
| contracts | Check access rights inside the search. A filter after the search can return too few results. | advice | supported | [OWASP](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/): “permission-aware vector and embedding stores” [Azure, vector filters](https://learn.microsoft.com/en-us/azure/search/vector-search-filters): “postfiltering can return fewer than k results” |
| explain-rag | A minute is about 130 words. | number | supported | [Wikipedia, words per minute](https://en.wikipedia.org/wiki/Words_per_minute): “100–125 wpm for a comfortable pace”. For slides. Audiobooks have 150 to 160. |
| help-centre | 58 pieces don’t need a database. | advice | supported | [pgvector README](https://github.com/pgvector/pgvector): “exact nearest neighbor search, which provides perfect recall”. Comparing all of them is the exact way. |

## The cases
We read all 72 cases in `src/content/checks` with one question: can an expert defend a “wrong” option? We changed twelve, and the explanation of one more. We read the 24 follow-ups with the same question.

| Case | What was wrong | What we did |
|---|---|---|
| model-2 | Some newer models have no temperature setting, and 0 does not give the same label every time. | The option says “if this model lets me change it”, and the reason says “nearly always”. |
| rag-1 | The case did not say that the page was missing from the prompt, so “it read the page but trusts its training” was possible. | It asks for the most likely reason, and says that the other one is rare. |
| rag-6 | The same problem, with a price. | It asks for a more likely explanation. |
| embed-3 | With two list lengths, the search does stop with an error, so a “wrong” option was right. | The case says that both lists have the same length. |
| embed-7 | It said that the numbers have no order. Some models put the most useful numbers first ([Gemini embeddings](https://aistudio.google.com/docs/embeddings)). | The reason only says that no number stands for a topic. |
| chunk-1 | It said that a long text is never cut. An embedding model has a limit. | The reason names the limit, and why the option is still wrong. |
| chunk-7 | “Cuts will fall inside rules” is not certain. | “Cuts can fall inside a rule”. |
| hybrid-1 | It said that all part numbers have this problem. In our own test, vector search found all four product codes. The missing page was a fair answer too. | “Many part pages look alike”. The case says that the page exists, and one option is new. |
| hybrid-2 | It said that a larger model can’t help at all. | “May do a little better”. |
| hybrid-6 | “The best 20 or so” is less than real systems use. | “A short list, such as the best 50”. |
| hybrid-8 | The explanation said to measure both groups, but not that a small group proves little. | It now says “with enough questions in each group”. |
| hybrid-9 | “Nearly none” was too strong for the meaning of a code. | “Very little”. |
| grounded-5 | One wrong answer can be luck, so “the other pages got in the way” was not certain. | The test has 20 answers with the other pages, and 20 without them. |

## Open
- [The Stanford book on information retrieval](https://nlp.stanford.edu/IR-book/) is the standard text for recall and MRR. Its server did not answer, so we do not cite it.
- We did not measure a large reranker, a second language model or a second embedding model.
