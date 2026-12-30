# To do
What is open for the whole site. `docs/SYLLABUS.md` has the plan of each lesson, and `docs/CHAPTERS.md` says how a chapter is built. Take an item out when it is done.

## Chapters
- [ ] **Chapter 5, `agents`:** nine lessons, their cases, rounds and drills, and a project. In work on `feat/chapter-agents`.
- [ ] **Chapter 6, `run`:** six lessons, their cases, rounds and drills, and a project.
- [ ] **Chapter 7, `interview`:** two lessons, their cases and rounds, and a project.
- [ ] **The optional lesson `memory`:** build it after `inject`.

## Ideas that the owner agreed to
- [ ] **Lesson "Python for this course"** (short, optional). For a developer who knows another language. It teaches only the Python that the code of our lessons uses: functions, lists, dictionaries, loops, `zip`, sorting, imports, and how to read an error message. The reader reads and changes code, in small parts like the tasks. No other lesson depends on it. Collect every `python` entry from the lessons, and teach those. Open: its place in the course (before chapter 1, or a link next to each task).
- [ ] **Voiceover:** the lesson text read aloud.
- [ ] **Auto mode:** the lesson goes on by itself, without a press for each thought. Plan it together with the voiceover, because the voice can set the pace.
- [ ] **Login with a Google account, and progress that is saved to it.** This changes a basic rule: today the site has no server and no accounts, and progress lives only in the browser. It needs a plan first: where the progress is stored, what personal data we keep and how a reader deletes it, the strict headers in `vercel.json`, and how existing progress in the browser moves into the account. The site must still work without a login.

## Checks
- [ ] Test the site on a real phone and with a screen reader. Safari and Firefox are not needed.
- [ ] Test chapter 1 against real interview questions that we did not write.
