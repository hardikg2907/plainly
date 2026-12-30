---
name: verify
description: Prove a change to Plainly in the built site before a commit. Use it by yourself before every commit that changes code, content or styles. It needs no yes from the owner. Not for a commit with only docs or tests.
---

# Verify a change to Plainly

Run this by yourself, without asking. The owner wants to be asked only before something goes online, as `docs/CHAPTERS.md` part 2 says.

## 1. What did the change touch?
Read `git diff` and `git diff --staged`. Then choose:

| Changed | Check |
|---|---|
| The text of a lesson, before its pictures exist | Steps 2 and 3 |
| A lesson, its pictures, its build or its round | Steps 2 to 5, and play `<id>` and `/follow/<id>` |
| A shared part, such as `src/lesson/` or `src/components/` | Steps 2 to 5, and play each lesson that uses it, or three different ones when all do |
| Another page | Steps 2 to 5, and play its path, such as `/words` or `/chapter/agents` |
| `scripts/` or `src/data/` | Steps 2 and 3, and run the script without `--ask`: the file must stay the same |

## 2. Types and tests
`npx tsc --noEmit`, and the tests of what changed, such as `npm test -- each/<id>.test lesson-files`. Before a merge into a shared branch: the whole suite, `npm test`.

## 3. The build
`npm run build`. It also checks the size of each page. Never raise a limit to get past it.

## 4. Play it
`npm run play -- <id>`, and for new or changed pictures also `--sizes=1440x790-dark,375x760-light`. It must report 0 faults.

## 5. Look
Open the images of the changed screens in `.play/<id>/`, on desktop and phone. Read the words next to the picture. The command can't see a wrong picture, so this step is never left out.

## Result
- Read the exit code of each command itself, because a pipe hides it.
- All steps pass: commit.
- A step fails: repair the cause and start again at step 2. Never switch a test off to pass.
- Say in your report which steps ran, and which did not.
- When several people or helpers work on one computer, run heavy commands one at a time.
- Stop only the processes that you started, by their saved PID.
