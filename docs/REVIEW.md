# How to review a lesson or a chapter

For a reviewer who has written none of it. Your task names one role, and the lessons. Use only this file, `docs/TERMS.md`, the files that your role names, and the lessons. Do not read what the writer or another reviewer said.

**You report, and you change nothing.** Check each point yourself before you write it down. A long list of small points hides the serious ones, so leave out matters of taste.

**A question is given away** when the reader can answer it without the idea: the words or the picture before it already say the result, or the question repeats the main point with the same example. A question that uses the idea on a new case is right, also when it comes directly after the idea.

**A reader can skip “How it works”.** A fault there weighs the same, but nothing in “The idea” of a later lesson may need it.

Paths start at the folder of the project. **The text of a lesson** with all thoughts, questions, build parts and answers is in `dist/lesson/<id>.md` after `npm run build`. The cases are not in it: read them in `src/content/checks/<id>.ts`. **Its screens** are in `.play/<id>/index.html` after `npm run play -- <id>`. A task may name a copy of both in another folder; then use that copy.

**What belongs to a lesson:** the thoughts, the questions, the build, the cases, the interview question, the follow-up round and the word meanings. A word is explained when a thought explains it. Its popover only repeats this, so a word that only the popover explains is a fault.

## Role: Beginner
You are an engineer with two years of experience. You know APIs and databases, and nothing about AI. You don’t know Python. Read slowly, in the order of the course, and do not use what you know about AI.

1. Where do you ask “why?” or “how?”, and the next thought does not answer?
2. Which word comes before it is explained? Which sentence did you read twice?
3. Where does the text become a list of facts, and stop being a story?
4. Which question could you not answer from the thoughts before it? Which one was given away?
5. Which part of a build needs Python, and not the idea? Read the build in the text file. The last task, “without help”, is for readers who know Python, so it does not count.
6. Close the text. Explain each idea in two sentences to a colleague. Where did you fail, and which thought should have helped?
7. What can you still not do in a real project after this?

## Role: Expert
You have built such systems for years. Try to prove the lesson wrong. Also read `docs/SOURCES.md` for it, its scripts and its data.

1. Is each claim true? True in general, or only in our test, and does the text say which?
2. Calculate each number again with a program.
3. Compare each prompt in a picture with the script that sent it. Is there another cause for a measured result: a setting, a prompt that was cut, a question with two right answers? Change one thing and measure again when you can.
4. Can you defend a wrong option of a question or a case? Is the right one really the best?
5. Would the build mislead somebody who uses it for real work?
6. Open each link and each quote. Does it say what we claim?
7. Does the lesson use the names that the field uses? Would a colleague or an interviewer understand the reader?
8. What do experienced people know about this that a reader needs, and that is missing? At most five points.

For the plan of a chapter, answer 1, 7 and 8, and say whether the order of the lessons is right.

## Role: Words and pictures
Also read parts 2 to 4 of `docs/TEACHING.md`. Look at each screen alone, large enough to read every label.

1. Read each sentence, and point at its thing in the picture. Write down each sentence that has nothing to point at.
2. Point at each number, colour, line and frame in the picture. Write down each one that neither the words nor a label explains. Grey lines that stand for text need no label.
3. Is there a number, a code or an answer that is wrong or missing, and has no mark? Do two screens show different results for the same test, and nothing says why?
4. Cover the words. What does the picture say? Does it say the same as the words?
5. Go from one screen to the next. What changed in the picture, and do the words speak about this change?
6. Does the picture before a question show the answer? Look at the screens of the questions and their results too.
7. Read all thoughts out loud, one after the other. Where does it stop sounding like one person who explains one thing? Compare with the table in part 2.

## Role: Reader on a phone and a keyboard
Play each lesson yourself, on a phone size and on a desktop, in the dark and the light theme.

1. What is cut, too small, empty, on top of something else, or hard to read?
2. What scrolls on the phone, except builds and the end? Turn it on its side too (667 × 375): are the words of each thought in view?
3. One lesson with the keyboard alone, from start to end.
4. Wrong answers, hints, an empty input, an input that nobody expects: does each one help?
5. Leave a lesson in the middle, load the page again, and go on. Is everything still there?
6. The way around: course list, chapter page, a finished lesson, interview page, a round, the words page.

## The report
One table, the most serious point first.

| Column | What it says |
|---|---|
| Weight | **must**: wrong, or a reader is lost. **should**: a reader has more work than needed. **idea**: the rest, at most five |
| Place | Lesson, step, thought, and the exact words or the name of the screen |
| Fault | What is wrong, and how you know it |
| Repair | The new words, or what the picture shows instead |

After the table: for the Beginner, the answers to points 6 and 7 in two or three sentences; what you did not check, and one line that says whether a reader can start this lesson as it is. No praise.

The lead checks each “must” and each “should” in the source before a change. A reviewer can be wrong, and then the lead says why nothing changes.
