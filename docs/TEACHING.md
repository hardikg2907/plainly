# How Plainly teaches

The reader is a developer who has never worked with AI models. They want to learn, not to be tested. A question that they can't answer yet feels like an exam, and they leave.

The aim is a reader who can do the work: they know what each part is, how it works inside, why it is there, where it breaks, and they have built its core. All fundamentals are on the site itself. Links lead further for those who want it. Talking about it in an interview is one section, not the frame.

## The rule above all others
**Show it, then ask it.** Every question can be answered from what the reader has just seen on this site. There is no test, no text box and no "try it first" before the teaching. The one exception is a guess, which is marked as a guess and has no wrong answer.

## The shape of a lesson
```
The idea      [ show → one question ] × 3 or 4  →  the whole picture  →  a place to stop
How it works  why → inside, by hand → where it breaks → build it
The end       three new cases → done → go further
```
The first half takes 9 to 13 minutes, the second 12 to 18. A lesson stays under about 32. `minutes.test.ts` works the number out.

**The idea**
1. **Start.** The title with its plain line, what the reader will understand, what they will build, and the time of each half.
2. **Show.** One idea, told in 2 to 8 thoughts. Each thought has the screen for itself, see "One thought at a time".
3. **One question.** It checks the idea that was just shown, and nothing else. It uses a new example, so it is not a memory test. A wrong answer explains itself in one or two sentences and offers the picture again.
4. **The whole picture.** One question goes through the whole diagram, one box and one sentence at a time.
5. **A place to stop.** "You have the idea", and in two sentences what comes next. A reader can stop here with a complete idea.

**How it works**, 20 to 28 thoughts

6. **Why.** The older or simpler way, and where exactly it fails. Then what the new way does about it.
7. **Inside, by hand.** The mechanism with two to four small numbers. The reader calculates one result. The formula comes after the calculation, with the same numbers in it, and never before.
8. **Where it breaks.** One measured case that surprises. The reader guesses, sees the result, then the reason, then what to do about it. This is what somebody with experience knows, and a video leaves it out.
9. **Build it.** See "The build".

**The end**

10. **Three new cases** that the site can mark, each about a situation that the lesson did not show.
11. **Done**, then "Go further": 2 to 4 links. Each says the part to read, how hard and how long it is, what it adds, and a question that it answers.

If a part does not help the reader to understand or to build, leave it out. A new word appears first in the picture, then in the text with its meaning, and only then in a question.

## The build
**The reader may know no Python.** Somebody who understood the lesson finishes every part with its idea alone.

- 3 to 5 small parts, each a function or a few lines. All the Python is there, except the gap. **The gap is the idea, never the syntax**: `x * y`, `total + size > room`. No gap needs a quote, a square bracket, a dot or the name of a method. When a gap would hold a long call, the call gets its own line before it, so that the gap is `points * times`.
- `say` tells what the lines do, in the words of the lesson, and ends with the question that the gap answers. `say` and `hint` stand alone.
- `python` explains each line that a developer from another language can't read, once, where it first comes. At most six.
- The first test of a part is the example that the reader calculated by hand, and `hint` points back to it.
- Try the wrong answers that a beginner gives. None may pass the tests.
- `play` runs the finished code and leads back to where it breaks. `then` asks about its result.
- **Never invite a change that then fails without a reason.** When any input works, say so. When only stored inputs work, offer them in `tries`, say why in one sentence, and give `miss` for all others.
- **A large download must serve the whole course, not one lesson.** Python does. A model in the browser for one task does not. For the real tools, use `own`: a closed part after the build, "Run it on your own computer", with a program that we ran ourselves and that says in plain words what is missing. It is free, it sends nothing away, and nobody needs it to go on.

## A picture never gives the answer away
Look at each question and at the picture and the words just before it. When they already say the result, show "?" there. The answer of a guess is nowhere before the guess, also not in the title.

## Interview
The question of each lesson lives in the section Interview. There the reader says the answer out loud or writes it, next to an outline: "The cause. The fix. The limit." Then the strong answer stands next to theirs, with a button that sends their answer to ChatGPT or Claude for feedback. This is practice and has no score. The follow-up round comes after it, see below.

## One thought at a time
The reader watches, and then reads. A press on "Continue" starts one movement. The picture moves and stands still, and only then the new words appear.

- **One thought** has one new idea or one new word, and at most about 35 words. When it needs more, it is two thoughts.
- **It follows from the one before.** Say how, with "so", "because" or "but". A list of short facts is hard to follow, even when each fact is easy. Read the thoughts out loud, one after the other.
- **Fill the gap.** Ask at each thought: what would a beginner ask now? If the next thought does not answer it, a thought is missing.
- **Earlier words leave the screen.** The reader can go back one thought, or open everything that they have read. So a thought must make sense when only its picture stands next to it.
- **Too much for the main line** goes into the popover of a word: an exact number that nobody needs in order to follow, an exception, the reason for a constant. Keep every idea that the interview answer, the cases and the round need.

## The site marks, the reader does not
A beginner can't judge their own answer, so the reader never ticks or grades it. Every score comes from questions with one right answer. The site says openly what the score means: you understand the ideas. Saying them well needs practice out loud, and the chat links are for that.

## When a question comes back
1. The interview question, with the outline hidden behind "Show the outline". The reader says or writes an answer, or skips it.
2. Three new cases, different from the ones in the lesson. Only these count.
3. The result, then the strong answer and the chat links. The strong answer never appears before the cases, because it would give them away.

## The follow-up round
A real interviewer does not stop after the first answer. This round has three harder questions in a row, and each one digs into the answer before it.

- The interviewer asks. If the question needs a fact that the lesson did not show, one short beat shows it first. Then the reader chooses what to reply, from three replies.
- The wrong replies are what a candidate says who only knows the short answer. After the choice, the strong reply appears with its reason.
- At the end, the three questions stand with their strong replies in one list, for reading out loud.
- It has its own result and changes neither “finished” nor “remembered”. It opens from the interview page of its question.

## The cases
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

## The chapters
`docs/SYLLABUS.md` lists every lesson with its interview question, the idea that its pictures must carry, and its follow-up round.

## Pictures
- A picture shows the mechanism, not a mood. If the reader covers the text, they can still tell what happens.
- One thing moves at a time. The eye always knows where to look.
- A name, a number or a label is in the picture only when the words on this screen use it. Other things of the same kind are quiet points without a name. Empty space is fine.
- A picture never repeats the sentence next to it.
- The diagram of the system is on the screen only when it is the subject: when a box is new or changes, and in the whole picture.
- A flat map shows only that similar things stand close together. When a lesson compares things with a question, it draws the measured distance: 1 minus the score.
- The same thing always looks the same: a question, a page, a piece, a number, the model. The shapes return in every lesson.
- Numbers in a picture are measured with the scripts in `scripts/`, or the picture says that they are made up. The source of a measurement stands in one line where the number first appears. A longer note goes behind the "i" button.
- A formula stays on one line, and a long calculation stands large in the picture.
- A small test can show luck. When fewer than about 30 cases stand behind a difference, the lesson says so.

## Facts
Collect the sources first, and write the lesson from them. Open each source, note the claim in `docs/SOURCES.md` with a short exact quote, and put 3 to 6 of them in the lesson’s `sources`. A claim that nobody checked goes out. When a result does not fit the story, change the story. A result from a small local model is a result of that model: say so.

A right number can still carry a wrong conclusion. Before you write "so", check these:
- **Another cause.** Could the prompt, the form of the answer or a setting explain the result? Change that one thing and measure again.
- **One right answer.** Each test question has exactly one answer that its page allows. Read the whole page, and not only the sentence with the answer.
- **All errors.** A comparison counts every kind of error, also the ones that do not fit the point. When the counts are too small to show a difference, teach the calculation with made-up counts, and then show the real ones.
- **Ours or everybody's.** "A program does this" needs a source. Without one, write "our program".
- **Luck.** Several answers to one question are one test. A group of 100% shows no luck, and it is still no proof.
- **The reason.** When a tool made a result worse, say why anybody still uses it. When nobody knows the cause, say that.

## Words
- One idea per sentence, about 15 words. Talk to the reader as "you".
- Use Deskly, the small shop, for every example, so the reader never has to learn a new story.
- **Title and plain line.** The title of a lesson or a chapter names the topic, as people in the field say it: "Embeddings and vector search". It may use a term that nobody has explained yet, because `line` always stands with it and says in plain words what the reader learns: "Find text with a similar meaning". Inside a lesson, each term is still explained first.
- **Use the real term.** Plain language explains a term, and never replaces it. Explain it once, link it, and use it from then on: "chunk" and not "piece", "rank" and not "place", "probability" and not "chance". An idea that has a name in the field gets this name. The rules and the list are in `docs/TERMS.md`. Read it before you write, and add your new terms.
- No word that was not explained before. Read each step as someone who has only seen the steps before it.
- Two short sentences that belong together are better than one long one. Three short ones without a link are a list.

## In code
`npm run new-lesson -- <id> <chapter> "<Title>"` makes the files of a lesson and prints what is still to do. The id names each file:

| File | What it holds |
|---|---|
| `src/content/order.ts` | The ids of all lessons, in the order of the course |
| `src/content/lessons/<id>.ts` | The lesson |
| `src/content/questions/<id>.ts` | The interview question |
| `src/content/checks/<id>.ts` | The cases |
| `src/content/follow/<id>.ts` | The follow-up round |
| `src/lesson/scenes/<id>.names.ts` | The names of the scenes |
| `src/lesson/scenes/<id>.tsx` and `<id>-deep.tsx` | The pictures. The `-deep` file loads after the page is there |

A picture file with another name goes in `ALSO` in `src/lesson/load.tsx`.

Each step has an `id`, and saved progress uses it. With another `id`, a reader who is in the middle of the lesson starts it again. A `say` holds one thought, with a line break between its two parts.
