# How Plainly teaches

The reader is a developer who has never worked with AI models. They want to learn, not to be tested. A question that they can't answer yet feels like an exam, and they leave.

## The rule above all others
**Show it, then ask it.** Every question can be answered from what the reader has just seen on this site. There is no test, no text box and no "try it first" before the teaching.

## The shape of a lesson
```
Goal  →  [ show → one question ]  × 3 or 4  →  the whole picture  →  say it yourself  →  three new cases  →  done
```
A lesson takes 7 to 10 minutes.

1. **Goal.** One screen. "After this lesson, you can answer:" and the interview question. Then what the reader will see, in one line, and a Start button. Nothing to type.
2. **Show.** One idea, told in 2 to 5 beats. A beat is one or two short sentences and one change in the picture. The words and the picture say the same thing at the same moment. The reader moves on with Enter, when they are ready.
3. **One question.** It checks the idea that was just shown, and nothing else. It uses a new example, so it is not a memory test. A wrong answer explains itself in one or two sentences and offers the picture again, in place.
4. **The whole picture.** The diagram plays once from start to end with everything in place.
5. **Say it yourself.** The interview question comes back. Under it are the names of the parts of a strong answer, as an outline: "The cause. The fix. The limit." The reader says it out loud or writes a few lines, both are fine. Then the strong answer appears next to theirs, with a button that sends their answer to ChatGPT or Claude for feedback. This is practice and has no score.
6. **Three new cases.** Three short questions that the site can mark, each about a situation that the lesson did not show.
7. **Done.** The text follows the result. With two or three cases right: the question they can now answer. With fewer: a kind word, and a way back to the main points. Then the words they met, and the day when the question comes back.

A new word appears first in the picture, then in the text with its meaning, and only then in a question.

## The site marks, the reader does not
A beginner can't judge their own answer, so the reader never ticks or grades it. Every score comes from questions with one right answer. The site says openly what the score means: you understand the ideas. Saying them well needs practice out loud, and the chat links are for that.

## When a question comes back
1. The interview question, with the outline hidden behind "Show the outline". The reader says or writes an answer, or skips it.
2. Three new cases, different from the ones in the lesson. Only these count.
3. The result, then the strong answer and the chat links. The strong answer never appears before the cases, because it would give them away.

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

## The first chapter
| # | Lesson | The idea the pictures must carry |
|---|---|---|
| 1 | What a language model does | It writes one word at a time, and each word is a likely one. It knows only its training and the text you send. |
| 2 | Why assistants make things up | It never saw your pages, so it writes a likely answer. Put the right page into the prompt, and the answer changes. |
| 3 | Text as points | Words don't match, but meaning does. Texts become places on a map, and near means similar. |
| 4 | Cutting pages into pieces | Too small loses the sense, too large mixes topics. Cut at headings, and keep the title on each piece. |
| 5 | When meaning is not enough | Codes look the same to vector search. Keyword search finds them. Join the two lists by place. |
| 6 | Prove that it got better | Run the same questions before and after. Look at each group, not only the total. |

## Pictures
- A picture shows the mechanism, not a mood. If the reader covers the text, they can still tell what happens.
- One thing moves at a time. The eye always knows where to look.
- The same thing always looks the same: a question, a page, a piece, a number, the model. The shapes return in every lesson.
- Numbers in a picture are measured with the scripts in `scripts/`, or the picture says that they are made up.

## Facts
Collect the sources first, and write the lesson from them. Open each source, note the claim in `docs/SOURCES.md`, and put 3 to 6 of them in the lesson’s `sources`.

## Words
- One idea per sentence, about 15 words. Talk to the reader as "you".
- Use Deskly, the small shop, for every example, so the reader never has to learn a new story.
- No word that was not explained before. Read each step as someone who has only seen the steps before it.
