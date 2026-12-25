# How Plainly teaches

The reader is a developer who has never worked with AI models. They want to learn, not to be tested. A question that they can't answer yet feels like an exam, and they leave.

## The rule above all others
**Show it, then ask it.** Every question can be answered from what the reader has just seen on this site. There is no test, no text box and no "try it first" before the teaching.

## The shape of a lesson
```
Goal  →  [ show → one question ]  × 3 or 4  →  the whole picture  →  say it yourself  →  three new cases  →  done  →  follow-up round
```
A lesson takes 10 to 13 minutes, and the follow-up round about 3 more. A hard mechanism may need more: the lesson about indexes takes 19. Depth comes before a short time, but still one thought at a time.

1. **Goal.** One screen. The title with its plain line, what the reader will see, in one line, and the interview question that they can answer after the lesson. Then a Start button. Nothing to type.
2. **Show.** One idea, told in 2 to 8 thoughts. Each thought has the screen for itself, see "One thought at a time". The reader moves on with Enter, when they are ready.
3. **One question.** It checks the idea that was just shown, and nothing else. It uses a new example, so it is not a memory test. A wrong answer explains itself in one or two sentences and offers the picture again. An idea can also end with something to try, without a question.
4. **The whole picture.** One question goes through the whole diagram, one box and one sentence at a time.
5. **Say it yourself.** The interview question comes back. Under it are the names of the parts of a strong answer, as an outline: "The cause. The fix. The limit." The reader says it out loud or writes a few lines, both are fine. Then the strong answer appears next to theirs, with a button that sends their answer to ChatGPT or Claude for feedback. This is practice and has no score.
6. **Three new cases.** Three short questions that the site can mark, each about a situation that the lesson did not show.
7. **Done.** The text follows the result. With two or three cases right: the question they can now answer. With fewer: a kind word, and a way back to the main points. Then the words they met, and the day when the question comes back.
8. **Follow-up round.** The main button on the done screen, and the reader can also skip it. See below.

A new word appears first in the picture, then in the text with its meaning, and only then in a question.

## One thought at a time
The reader watches, and then reads. A press on "Continue" starts one movement. The picture moves and stands still, and only then the new words appear.

- **One thought** has one new idea or one new word, and at most about 35 words. When it needs more, it is two thoughts.
- **It follows from the one before.** Say how, with "so", "because" or "but". A list of short facts is hard to follow, even when each fact is easy. Read the thoughts out loud, one after the other.
- **Fill the gap.** Ask at each thought: what would a beginner ask now? If the next thought does not answer it, a thought is missing.
- **Earlier words leave the screen.** The reader can go back one thought, or open everything that they have read. So a thought must make sense when only its picture stands next to it.
- **Too much for the main line** goes into the popover of a word: an exact number that nobody needs in order to follow, an exception, the reason for a constant. Keep every idea that the interview answer needs.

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
- It has its own result and changes neither “finished” nor “remembered”. It stays open on the finished lesson and on the interview page of its question.

## The cases
They live in `src/content/checks.ts`, nine for each interview question:
```ts
export interface Check { id: string; ask: string; options: { text: string; why: string }[]; ok: number }
/** The key is the id of the interview question. Three for the lesson, then two sets of three for return days. */
export const CHECKS: Record<string, Check[]>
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
- A small test can show luck. When fewer than about 30 cases stand behind a difference, the lesson says so.

## Facts
Collect the sources first, and write the lesson from them. Open each source, note the claim in `docs/SOURCES.md`, and put 3 to 6 of them in the lesson’s `sources`.

## Words
- One idea per sentence, about 15 words. Talk to the reader as "you".
- Use Deskly, the small shop, for every example, so the reader never has to learn a new story.
- **Title and plain line.** The title of a lesson or a chapter names the topic, as people in the field say it: "Embeddings and vector search". It may use a term that nobody has explained yet, because `line` always stands with it and says in plain words what the reader learns: "Find text with a similar meaning". Inside a lesson, each term is still explained first.
- No word that was not explained before. Read each step as someone who has only seen the steps before it.
- Two short sentences that belong together are better than one long one. Three short ones without a link are a list.

## In code
A lesson is a file in `src/content/lessons`. Each step has an `id`, and saved progress uses it. Never change the `id` of a step that readers have seen. When you remove or split a step, send its old name to a step that exists in `src/lib/old-steps.ts`. A `say` holds one thought, with a line break between its two parts.
