# How Plainly teaches

This is the only place for the tone, the language, the pictures and the way of teaching. `docs/TERMS.md` has the list of terms, `docs/DESIGN.md` the look, and `docs/CHAPTERS.md` the way from a plan to a finished chapter. The lesson `docs` (“Document parsing”) is the model: read its text and play it before you write.

A rule with *(test)* is checked by `npm test`. All others need a reader.

## 1. The reader
An engineer who is new to AI. They know code, APIs, databases and deadlines, and nothing about models. Explain the AI part completely, and nothing that every engineer knows. They may know no Python.

They come to be able to do the work: what each part is, how it works inside, why it is there, where it breaks, and how to build its core. All fundamentals are on the site itself, and links lead further. Interview practice is one section, not the frame.

## 2. Tone: tell it as a story
Sound like a senior colleague who explains an idea at your desk: calm, exact, and interested in the problem. The videos of 3Blue1Brown have this tone. Take the way they think, not their long spoken sentences.

1. **Start with a problem or a question.** The name of an idea comes when the reader needs it.
2. **Each thought answers the one before, or shows where it fails.** Try it: swap two thoughts. If the text still works, it is a list and not a story.
3. **Try the obvious way first, and let it fail.** The better way is then something that the reader could have found.
4. **Speak to the reader.** “You” decides, tries and builds. “We” is the site, and what we measured.
5. **Take the space that the idea needs.** Many small steps are better than one full screen. Never press two steps into one to save time. When a lesson gets too long, make two lessons.
6. **Say it directly.** Add a caution only when the reader would do something else because of it, and say what to do.
7. **Talk about the idea, and never about the lesson.** *(test)* No note that an example is made up, that a picture is a sketch, or how we made a test. Engineers know what an example is. `docs/SOURCES.md` is the place for that. One pointer is fine where the reader would stop and ask: “How a search knows this is the next lesson.” Point only to a lesson that is online. For a planned one, say what the thing is in one sentence, and nothing about the lesson.
8. **No hype, praise, jokes, idioms or exclamation marks.** Nothing childish, and nothing that sounds like an exam.

| Not | But |
|---|---|
| “A search needs plain text. This is text extraction. When it also keeps order and tables, it is document parsing.” | “A search can only read plain text. So a program must get the text out of this PDF. What can go wrong?” |
| “Temperature is a setting of the model.” | “So each next token has a probability. Must the model always take the most likely one?” |
| “Now we look at reranking.” | “The right page is in the list, but at rank 7. How do we get it to the top?” |
| “Take four made-up questions.” | “Take four questions.” |
| “This is a small test, and it can be luck.” | “It got worse on 3 of 14 questions. That is too few to decide, so test more of them.” |
| “It is important to test your search.” | “You change the chunk size. How do you know that the search got better, and not worse?” |

## 3. Language
1. **Everyday words, short sentences.** About 15 words in a sentence, and never more than 24 *(test)*. About 35 words on a screen, and never more than 45 *(test)*.
2. **Use the real term.** Plain words explain a term, and never replace it. Explain it once, link it with `[[word-id|text]]`, and use it from then on: “chunk” and not “piece”. An idea that has a name in the field gets this name. Before you write, read `docs/TERMS.md`, and add your terms to it.
3. **One new term on a screen** *(test)*. No word before it is explained *(test for questions)*. A term that was explained only under “How it works” is explained again in the next lesson that needs it, because a reader can skip that part.
4. **Say the fact, and not that there is one.** The reader must be able to do the step by hand after reading it.
5. **“Say” or “take” starts an example. “In our test” means that we measured it.** Nothing else is needed to tell them apart.
6. **It must also work out loud.** Read the thoughts one after the other, as a voice would. Short sentences without a link between them sound like a list, so join them with “so”, “because” or “but”.
7. **The title names the topic as people in the field say it**, and the plain `line` under it says what the reader learns. Only a title may use a term that nobody has explained yet.
8. Use Deskly, the small shop, for every example, so nobody has to learn a new story. The apostrophe is ’ *(test)*.

| Not | But |
|---|---|
| “The positions also give the repair.” | “Both texts on the left have x 50. Both on the right have x 300.” |
| “This improves the ranking quality.” | “The right page moves from rank 7 to rank 1.” |
| “Rows need context.” | “A row says “89, 63, 12”. Which number is the price?” |

### Marks in a thought
The reader looks at the mark first, so it must be worth it. Many screens need none.

1. **At most one `**mark**` on a screen, and at most seven words** *(test)*.
2. **A new term gets the mark** where the lesson explains it: `**[[verdict|verdict]]**`. Later it has only its link.
3. **Without a new term, mark the new fact**: the result, the decision or the thing that is wrong. Never mark a word only because it is important in general.
4. **The picture shows the marked thing too.** When it does not, mark something else, or nothing.
5. **A calculation that the reader should follow gets its own line**, with only numbers and signs: `56 ÷ 70 = 0.80`. It stands between the two parts of the thought and does not count as a part.
6. **A question ends with what it asks.** The situation comes first, because the page shows the two in different sizes.

## 4. Words and picture
On each screen, the words and the picture say the same thing at the same moment. The reader hears the words and finds them in the picture without searching.

1. **The words lead the eye to one thing**, and this thing has the same name in the picture.
2. **The new fact is what stands out most.** Mark it, and leave everything else quiet. When the text is about x, the x values are lit.
3. **Everything in the picture has a meaning that the reader can name**: each number, line, colour, frame and dark square. A column of numbers has a header. When you can’t say what a mark means, take it out. **Mark every result that is wrong, missing or empty**, also when the text is about another one. What has no mark looks right.
4. **When the picture changes, the words say what changed**, and nothing else moves. One movement for each press. Something that is copied or sent stays where it was. Results stand under a title that says which question they answer. The new words come after the picture stands still.
5. **The words do not talk about something that is not there.** A question to a model, an answer or a number from the text is also in the picture. An example text that we wrote starts with “Say …” in the thought or in the picture, so that nobody takes it for a real answer.
6. **Say when the example or the data changes**: “Our real guide came out mixed like this too.” When you come back: “Back to our page.”
7. **Choose the kind of picture by the idea.** When the idea grows step by step, keep one picture on the screen and change a little at a time. When the subject changes, draw a new one. Neither is a rule for a whole lesson.
8. **Show how it works, not a mood.** Cover the text: the picture still tells what happens. Cover the picture: the text still makes sense.
9. **Never give the answer away.** Look at the question, and at the picture and the words before it. When they already say the result, show “?” there. The answer of a guess is nowhere before the guess, also not in a title.
10. The same thing has the same look in every lesson: a question, a page, a chunk, a model. Use the shapes in `src/lesson/scenes/shapes.tsx`. A formula stays on one line. The diagram of the system is there only when it is the subject.

A good example is the step `places` of the lesson `docs`. One page stays for ten thoughts. The boxes appear, then x and y, then the way of the program, then only the x values are lit, then the line in the middle and the empty strip around it. The wrong answer of the model is another example, so it has its own picture.

## 5. The way of teaching
**Show it, then ask it.** Every question can be answered from what the reader has just seen. There is no test before the teaching. The one exception is a guess, which is marked as a guess and has no wrong answer.

```
The idea      [ show → one question ] × 3 or 4  →  the whole picture  →  a place to stop
How it works  why → inside, by hand → where it breaks → build it
The end       three new cases → done → go further
```

**The idea**
1. **Start.** The title with its plain line, what the reader will understand and build, and the time of each half.
2. **Show.** One idea, in as many thoughts as it needs. When it gets more than about ten, there is a second idea in it: split the step there. The first part keeps its `id`, the second gets a new one, and each part has its own question.
3. **One question** about this idea, with a new example. A wrong answer says why it is wrong, in one or two sentences, and offers the picture again.
4. **The whole picture.** One question of a customer goes through the whole diagram, one box at a time.
5. **A place to stop.** A reader can stop here with a complete idea.

**How it works**

6. **Why.** The older or simpler way, and where exactly it fails. Name the tools that people use for this in real work, and say what each one does.
7. **Inside, by hand.** The mechanism with two to four small numbers. The reader calculates one result. The formula comes after the calculation, with the same numbers in it.
8. **Where it breaks.** One measured case that surprises. The reader guesses, sees the result, then the reason, then what to do. This is what somebody with experience knows.
9. **Build it.** See part 6.

**The end**

10. **Three new cases** that the site can mark.
11. **Go further:** 2 to 4 links. Each says the part to read, how hard and how long it is, what it adds, and a question that it answers.

**Which half?** A term that later lessons use from the start, such as *token*, belongs in the idea. A term that only explains the inside, such as *logit*, belongs in “How it works”.

**A question in “How it works”** stands after each calculation by hand and after each case that breaks. A step that only leads to the next one, such as “why”, needs none. Three steps in a row without a question are too many.

At each thought, ask what a beginner would ask now. If the next thought does not answer it, a thought is missing. If a part does not help the reader to understand or to build, leave it out. An exact number, an exception or the reason for a constant goes into the popover of a word.

## 6. The build
**The reader may know no Python.** Somebody who understood the lesson finishes every part with its idea alone.

- 3 to 5 small parts, each a function or a few lines. All the Python is there, except the gap. **The gap is the idea, never the syntax**: `x * y`, `total + size > room`. No gap needs a quote, a square bracket, a dot or the name of a method. When a gap would hold a long call, the call gets its own line before it, so that the gap is `points * times`.
- `say` tells what the lines do, in the words of the lesson. The same word means the same thing in both: when “text” is what comes out of a file, the code does not call the file a text. `say` ends with the question that the gap answers. `say` and `hint` stand alone.
- `python` explains each line that a developer from another language can't read, once, where it first comes. At most six.
- The first test of a part is the example that the reader calculated by hand, and `hint` points back to it.
- Try the wrong answers that a beginner gives. None may pass the tests.
- `play` runs the finished code and leads back to where it breaks. `then` asks about its result.
- **Never invite a change that then fails without a reason.** When any input works, say so. When only stored inputs work, offer them in `tries`, say why in one sentence, and give `miss` for all others.
- **A large download must serve the whole course, not one lesson.** Python does. A model in the browser for one task does not. For the real tools, use `own`: a closed part after the build, "Run it on your own computer", with a program that we ran ourselves and that says in plain words what is missing. It is free, it sends nothing away, and nobody needs it to go on.

## 7. Questions, cases and the interview
The site marks, and the reader does not: a beginner can’t judge their own answer. Every score comes from questions with one right answer, and the site says what it means: you understand the ideas.

- Ask for a decision in a real situation, and never for a definition. The situation is new: a question that repeats the main point, or the example that the reader has just seen, only tests the memory.
- Every wrong option is a mistake that a real beginner makes, and it says why it fails. No joke options. The right one is not the longest. An expert can’t defend a wrong one.

### The interview question
It lives in the section Interview. The reader says the answer out loud or writes it, next to an outline: “The cause. The fix. The limit.” Then the strong answer stands next to theirs, with a button that sends their answer to ChatGPT or Claude for feedback. This is practice and has no score.

### When a question comes back
1. The interview question, with the outline hidden behind "Show the outline". The reader says or writes an answer, or skips it.
2. Three new cases, different from the ones in the lesson. Only these count.
3. The result, then the strong answer and the chat links. The strong answer never appears before the cases, because it would give them away.

### The follow-up round
A real interviewer does not stop after the first answer. This round has three harder questions in a row, and each one digs into the answer before it.

- The interviewer asks. If the question needs a fact that the lesson did not show, one short beat shows it first. Then the reader chooses what to reply, from three replies.
- The wrong replies are what a candidate says who only knows the short answer. After the choice, the strong reply appears with its reason.
- At the end, the three questions stand with their strong replies in one list, for reading out loud.
- It has its own result and changes neither “finished” nor “remembered”. It opens from the interview page of its question.

### The cases
Each lesson has nine, in `src/content/checks/<id>.ts`, for its interview question:
```ts
export interface Check { id: string; ask: string; options: { text: string; why: string }[]; ok: number }
/** Three for the lesson, then two sets of three for return days. Saved progress uses each id. */
export const cases: Check[]
```
- Each set of three covers three different parts of the strong answer.
- Ask for a decision in a real situation: "A teammate wants a bigger model to fix the wrong refund days. What do you say?" Or show a candidate's answer and ask which part is missing or wrong. Never ask for a definition.
- Three or four options. Every wrong one is a mistake that a real beginner makes, and `why` says in one or two sentences why it fails. No joke options, and the right one is not the longest.
- Everything needed was shown in the lesson. Only the situation is new.

## 8. Facts
Collect the sources first, and write the lesson from them. Open each source, note the claim in `docs/SOURCES.md` with a short exact quote, and put the 3 to 6 most important ones in the `sources` of the lesson. A page that only shows that a tool exists stays in `docs/SOURCES.md`. A claim that nobody checked goes out. A claim that follows from the way a thing works, but that nobody measured, needs its reason in the lesson and words such as “expect” or “can”. In `docs/SOURCES.md` its evidence is “follows from”, with the claims behind it. When a result does not fit the story, change the story.

Each measured number comes from a file that a script in `scripts/` made, and never from your keyboard. Before you write “so” after a number, check:
- **Another cause.** Could the prompt, the form of the answer or a setting explain the result? Change that one thing and measure again.
- **The whole prompt.** The picture of a prompt shows every sentence that the test sent, also “You are the support assistant of …”. The picture of a request also shows each setting that changes the answer, such as thinking that is switched off. A reader who copies the request must get what we got. When one is left out, `docs/SOURCES.md` says which one, and why it can’t change the result. On a phone, a long prompt uses the smallest text size and the full width, and marks one part at a time.
- **One right answer.** Each test question has exactly one answer that its page allows. Read the whole page.
- **All errors.** Count every kind of error, also the ones that do not fit the point. Read the raw answers behind the main number.
- **Ours or everybody’s.** “A program does this” needs a source. Without one, write “our program” or “our model”. Say once that it is a small model, where it first answers. Its exact name and version stand in `docs/SOURCES.md`, not in the lesson.
- **Luck.** Several answers to one question are one test. When a model samples, give each question its own seed: with one seed for all, their mistakes come together, and the totals of the runs differ far too much. When fewer than about 30 cases stand behind a difference, do not write that one way is better. Say what to do next, or teach the calculation with example numbers. Two results that are nearly the same do not prove that a change has no effect: write “does not show a difference”, and never “shows no difference”.
- **The reason.** When a tool made a result worse, say why anybody still uses it. When nobody knows the cause, say that.

The conditions of each test (how many cases, who wrote them, what was not tested) stand in `docs/SOURCES.md`. The lesson says only what changes a decision of the reader.

## 9. In code
`npm run new-lesson -- <id> <chapter> "<Title>"` makes the files of a lesson and prints what is still to do. The id names each file:

| File | What it holds |
|---|---|
| `src/content/order.ts` | The ids of all lessons, in the order of the course |
| `src/content/lessons/<id>.ts` | The lesson |
| `src/content/questions/<id>.ts` | The interview question |
| `src/content/checks/<id>.ts` | The cases |
| `src/content/follow/<id>.ts` | The follow-up round |
| `src/components/figures/<id>.tsx` | The two drawings of the lesson, for lists and for the next step |
| `src/lesson/scenes/<id>.names.ts` | The names of the scenes |
| `src/lesson/scenes/<id>.tsx` and `<id>-deep.tsx` | The pictures. The `-deep` file loads after the page is there |

A picture file with another name goes in `ALSO` in `src/lesson/load.tsx`.

Each step has an `id`, and saved progress uses it. With another `id`, a reader who is in the middle of the lesson starts it again. A `say` holds one thought, with a line break between its two parts.
