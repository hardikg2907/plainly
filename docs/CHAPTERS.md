# From a plan to a finished chapter

How one lead and a few writers build a chapter that is as good as the first one, without help from the owner on the way. `docs/TEACHING.md` says what a good lesson is, `docs/TERMS.md` which words we use, `docs/DESIGN.md` how a screen looks, `docs/REVIEW.md` how others check it. This file says who does what, in which order, and when a step is done.

**The aim, for every decision:** a reader who finishes the course is ready to work as an AI engineer. Every fundamental is on the site, with what it is, how it works and why it exists.

## 1. The rule that keeps the quality
**A step is done when its gate is passed, and not when somebody says that it is done.** There are three kinds of gate, and every lesson passes all three:

1. **The machine.** `npm run check` for the content, the code and the build. `npm run play -- <lesson>` for every screen.
2. **Fresh eyes.** Reviewers who have written none of it, with the roles in `docs/REVIEW.md`.
3. **The lead.** Reads each sentence and looks at each screen at a readable size. A report never replaces this.

**A fault is found once.** When the owner or a reviewer finds a kind of fault that no gate has caught, do three things in the same change: repair every place that has it, write the rule where a writer will look for it, and add a test when a machine can see the fault. When a rule is wrong, change the rule.

## 2. Who does what
| Role | Does | Never |
|---|---|---|
| Lead, one for a chapter | The plan, the tasks, the third gate, merges, the whole chapter at the end | Writes a lesson and also passes it |
| Researcher | One source pack for each lesson: sources, measurements, a tested build | Changes the lessons |
| Writer, one for a lesson | The lesson, its pictures, build, cases and round | Merges, or changes shared files without asking |
| Reviewer, fresh each time | One role of `docs/REVIEW.md` | Changes anything, or sees what the writer or another reviewer said |

Each writer has an own branch and an own worktree, and runs `npm ci` there first. At most four heavy jobs run on one machine at a time, and a language model takes one call at a time.

**When to ask the owner.** Before anything goes online, for a new package or service that costs money or sends data away, and when a chapter needs other lessons than `docs/SYLLABUS.md` plans. For everything else, take the option that teaches better, and tell the owner in the last report.

## 3. The order
### Step 1: the plan of the chapter
Start from `docs/SYLLABUS.md`. For each lesson, write one row:

- the problem that it starts with, and what the reader has from the lesson before
- its three or four ideas, each as one sentence that is true or false, and the picture that carries each one
- why the thing exists: the simpler way, and where it fails
- the calculation by hand, the case that surprises, and the function that the reader builds
- the terms that it explains, with the names that the field uses

Then read the rows as one story. Does each lesson need the one before? Does an idea come twice? What would an engineer still not be able to do after it?
**Gate:** the role *Expert* reads the plan and names what is missing or wrong.

### Step 2: a source pack for each lesson
Collect first, and write later. The pack has:

1. What earlier lessons already explain.
2. The older way and where it fails, with a source.
3. The mechanism in small steps, with an example of two to four small numbers. Calculate each number with a program.
4. Two or three failures, and a measurement for the best one. Write the test cases before you see a result. Save the raw answers.
5. The build: small Python functions, their tests, and the wrong answers of a beginner. Run all of it.
6. Two to four links to go further. Open the exact part that you recommend.
7. A table with each claim, the exact words of the source, the link and the year. A claim without an opened source is “not backed”, and it stays out of the lesson.

**Rules for the pack:**
- `CASES.md` holds the cases, the right answers and what you expect. It is finished before the first result.
- At the top stand at most ten points that the writer must know, first those that do not fit the plan. A result that weakens the story is as important as one that fits it.
- Each number has its cases, the exact version of the model, every setting, the whole prompt, and a 95% range when it is a share.
- A version that is compared with another one differs from it in one thing only. When thinking changes a result, measure with it and without it.
- Compare each method with chance and with the cheaper way. A pattern that grades answers can pass a wrong one, so read the answers too.
- Never call a grade by a model “a label by a person”.
- Before a long set of runs, time three cases. Save after each answer, so a run can go on after a stop.

**Gate:** the lead reads the raw answers behind each main number, and goes through the six checks under “Facts” in `docs/TEACHING.md`.

### Step 3: the lesson as text
Run `npm run new-lesson -- <id> <chapter> "<Title>"`. It makes all files and names the next steps. Then write all thoughts with their `pic` lines, the questions, the build, words, links and sources. Draw nothing yet. A text costs little to change now, and much after the pictures.

The writer reads the thoughts out loud, one after the other, without the questions. It must sound like one person who explains one thing.
**Gate:** `npm run check`, then the roles *Beginner* and *Expert*, then list A.

### Step 4: the pictures and the build in the page
Draw one picture for each `pic` line, with the shapes in `src/lesson/scenes/shapes.tsx`. When the words and a picture do not fit, change the one that explains worse. Then run `npm run play -- <id>` and look at every screen on its report page.
**Gate:** `npm run play -- <id>` without a fault, then the role *Words and pictures*, then list B.

### Step 5: the first lesson alone, then the others
Take one lesson of the chapter through steps 2 to 4 before another lesson is written. What its gates find goes into the tasks of the other writers. The source packs of the others can start earlier: when the first pack has passed its gate, its findings go into the tasks of the other researchers. In the first chapter, a build had to change its form after seven lessons were written.

### Step 6: questions, cases, rounds and drills
After the lessons, because they use them. A drill that a build replaces goes away, and nothing links to it.

### Step 7: the whole chapter
Merge every lesson with `--no-ff` into the branch of the chapter, and run both commands there. All four roles read or play the whole chapter in order. Then the lead goes through list C.

### Step 8: the owner, then online
Show the owner the chapter on a local server, with a report of one page: what the reader can do now, what you decided and why, and what nobody has checked. After a yes, it goes online. A push to `main` publishes the site.

## 4. A task for a writer
Everything that a writer needs is in the repo. So a task is short:

> Write the lesson `<id>` of the chapter `<chapter>`. Branch `feat/lesson-<id>`, own worktree, from `<base>`. Read `CLAUDE.md`, `docs/TEACHING.md`, `docs/TERMS.md`, `docs/DESIGN.md`, `docs/CHAPTERS.md` and your source pack `<path>`. Read the text of the lesson `docs` and play it, because it is the model. Then read the lessons before yours: your reader has seen exactly those. Do step 3, commit, report the full text and wait. After the answer, do step 4. Your ports: `<ports>`. Start no other agents.

**The report** has the commit, the result of each command, each number with its source, the corrections in older text, and what you did not check. Name failures openly.

When a writer needs more than this, the guide has a gap. Close the gap in the guide, not in the task.

### A lesson that exists already
Its facts, its numbers and its build are checked, so the work is the story and the pictures.

1. Run `npm run build` and `npm run play -- <id>`. Open the report page and look at every screen. Go through the roles *Beginner* and *Words and pictures* of `docs/REVIEW.md` yourself, and write down each fault with its place.
2. Read only the thoughts, one after the other, as a voice would. Where it is a list, tell it again as a story: a problem, the obvious way, where it fails, the better way. Where it is good, leave it.
3. Repair words and picture together. A thought that holds two ideas becomes two thoughts. When a reader asks “why?” or “how?” and nothing answers, add the thought. A whole step may be new too, when the story needs it: give it its own `id`, and put `why` first in “How it works” when it is missing.
4. Keep the `id` of each step, the measured numbers and the names in the build. A reader who is in the middle of the lesson goes on at that `id`. Answers to questions are not saved, so a question may change its words, its options and its kind. A name in the code that must change has its old name in `was`. A claim that is new needs an opened source.
5. Look at what stands around the lesson, because it repeats its words: `minutes` (a test compares it), the question, the cases, the follow-up round, the meanings in `src/content/words.ts`, and `docs/TERMS.md`. Change the parts that no longer fit.
6. Then the gates of step 3 and step 4 count, as for a new lesson.

The report shows, for each step that changed, the fault, and the old and the new text.

## 5. List A: the text
- [ ] The first thought is a problem or a question. Swap two thoughts: does the text break? If not, it is a list.
- [ ] Read only the first sentence of each thought. Does the story hold?
- [ ] Each idea has its name from the field, and uses it after the explanation. Compare with `docs/TERMS.md`.
- [ ] Why, a calculation by hand, a case that breaks, a build: all four are there. The formula comes after the calculation.
- [ ] Each question can be answered from the thoughts before it, and nothing before it gives the answer away. The right option is not the longest. This was the most frequent fault: put the right option next to the last three thoughts and their pictures. When they share a number or half a sentence, the question needs a new case.
- [ ] An expert can’t defend a wrong option, and a beginner would choose each one. An option that nobody takes does not count.
- [ ] A question and a case ask for a decision in a new situation. The example of the lesson with other names is not a new situation, and “ten times longer” after a screen that says “ten times longer” is not one either.
- [ ] Each measured number has a file and a script. No other cause explains the result.
- [ ] An example shows what its sentence says. Calculate it, and compare it with the numbers around it: a loss of 3.9 does not show “worse than a blind guess” when a blind guess has 5.7.
- [ ] A comparison of two models gives both the same input. Texts that one of them wrote or ended favour this one.
- [ ] Two results that seem to differ are explained. A reader sees 0.54 for “the right section” on one screen and 0.49 later, and asks why. Write down each number of the lesson with what it counts, and compare them. Bring them to the same unit first: 12 ms for a token is 82 tokens a second, and that breaks a “limit” of 38 on a later screen.
- [ ] When a chapter uses several small models, each result names its model. “Our model” means one model in all lessons, and all token IDs of a lesson come from one tokenizer.
- [ ] A range or a comparison says for which systems it holds. “Other languages need more tokens” is true for our tokenizer and some languages, and false for many.
- [ ] Each result says what it counts: how many cases, and with which search, prompt or model. When a test has two kinds of case, the text gives both results, also the one that does not fit the story.
- [ ] The words, the pictures and the code of the reader use the same data in the same form: whole pages or chunks, one row or five. Run the build, and compare its first results with the pictures.
- [ ] Read the files of the measurements again when the text is ready. A result that weakens the story, or a control test, stands in the lesson and not only in the file.
- [ ] Advice for a service of others follows the page of that service to its end, also the part about common mistakes.
- [ ] Advice fits the app that the lesson itself builds. Prompt caching does not help when each question puts another page at the start. Compare each piece of advice with what earlier lessons said about the same thing.
- [ ] A repair that the lesson recommends was tried on our own data. When it does not help there, the lesson says so.
- [ ] Each question that a thought asks gets its answer, and each decision that a number prepares is made. “Is that enough to ship it?” needs a yes or a no.
- [ ] A calculation belongs to the method that it explains. After a count of shared words, a reader believes that vector search counts words.
- [ ] No wrong option repeats a mistake that a reader could learn from it, and each “once”, “never” and “the whole” is exactly true.
- [ ] Each gap of the build is an idea and not Python. The wrong answers of a beginner fail with a reason.
- [ ] Nothing from an earlier lesson is explained again, except a term from its part “How it works”.
- [ ] Each problem that the lesson opens is closed. Each name in a list has an example before the lesson counts with it.
- [ ] A total that goes up does not say why. Look at the group and at the message itself. When two things changed, no single one gets the credit, unless a run separates them.
- [ ] All of a count is explained: “27 were sent back, 5 of this kind, 9 of that kind” makes the reader ask about the other 13.
- [ ] When several tries were measured, the text says how many, and shows one that did not help. A rule that we chose after we saw the results is tried on new data, or the text says so.
- [ ] A share from few cases gets its range. “Over the limit” is said of the measured share, and “yes” only when the whole range is over it.
- [ ] A method says when it stops working, and a check says what it does not stop. No build moves money or deletes data before a person agrees, unless it stays inside a limit that a person has set.
- [ ] The build also gets bad input: a missing field, nothing found, a division by zero.
- [ ] An idea has at most about eight thoughts before its question, and two questions never follow each other. In a guess, all options have the same form.
- [ ] The lessons next to a new one still say the right thing about “the last lesson” and “the next lesson”.

## 6. List B: the pictures
Open the report of `npm run play` and look at one screen at a time. Small pictures hide faults.

- [ ] Read a sentence and point at its thing in the picture. If you must search, repair it.
- [ ] Each number, colour, line and frame in the picture is named in the words or on a label.
- [ ] A sign has one meaning in a lesson: × is “times” or “wrong”, and not both. Its legend stands on the first screen that shows it.
- [ ] A drawing without numbers is a claim too. When the words say “they fit”, “this is added” or “the nearest”, the shades and sizes must show it, so calculate them from numbers. The same thing has the same length in two pictures that a reader compares.
- [ ] A number and the picture next to it show the same setup: the same prompt, the same marks, the same settings. A count for one case does not stand under the picture of another.
- [ ] Words and picture use the same term, the same number and the same example. When the words speak about one chat, the picture does not show another.
- [ ] A flow runs in the same direction as in the lesson before: when text went up through the layers there, it goes up here too.
- [ ] When the words change, the picture changes or marks another part. A cross next to a thing says what is wrong with it.
- [ ] A question, an answer or a value from the text is also in the picture.
- [ ] The picture before a question does not show its answer. The cover does not show the answer to a later guess.
- [ ] Black is what the words speak about, and grey is what it is compared with. A tick is “passes”, a cross “fails”, a question mark “not known”, and a dashed frame “empty or missing”.
- [ ] A cut in a page or a reply shows “...” at its place. What a model wrote stands exactly as in its file, and an example of ours has “say” on the screen too.
- [ ] A mark on a line stands exactly at its value, and no number stands on a line. What happens last stands last.
- [ ] JSON on a screen is valid, and field names and values stand in the code font everywhere.
- [ ] A shared part comes from the other scenes, such as `api-parts.tsx` and `reply-parts.tsx`, and is never copied.
- [ ] The picture fills its panel. No empty room, no label on top of a line, no text that is cut.
- [ ] Dark, light, desktop and phone all work (play the two other themes with `--sizes`, see part 8), and colour is never the only sign.
- [ ] No thought scrolls on a phone, no word runs out of a small box, and no picture jumps between two thoughts. The command does not find a word that runs out of its box, so look.
- [ ] A wrong answer, a hint and an unknown input all say something useful.

## 7. List C: the whole chapter
- [ ] Play all lessons in order, in one sitting. What comes twice, and what is missing between two lessons?
- [ ] The same thing has the same word, the same number and the same shape in every lesson.
- [ ] Cases, rounds, drills and the words page fit the lessons.
- [ ] Saved progress still works: a step that readers know keeps its `id`, and a name in a build that changed has its old name in `was`.
- [ ] `docs/SYLLABUS.md`, `docs/TERMS.md` and `docs/SOURCES.md` are true.
- [ ] The course list, the chapter page and the interview page show the new lessons.
- [ ] `npm run check` and `npm run play` pass on the merged branch.

## 8. Tools
| Command | For |
|---|---|
| `npm run new-lesson -- <id> <chapter> "<Title>"` | All files of a new lesson, with the right form |
| `npm test -- each/<id>.test lesson-files` | Tests one lesson in a few seconds, while you write it |
| `npm run check` | Types, all tests, the build and the size of each page |
| `npm run play -- <lesson> …` | Plays lessons from start to end on desktop and phone, with wrong and right answers. Build first. It fails when something scrolls, is cut or throws an error, and shows each screen next to its words in `.play/<lesson>/index.html`. The images `sheet-<size>-NN.png` next to it show many screens at once. For the other themes, add `--sizes=1440x790-dark,375x760-light`. Each run replaces the report of the lesson before it, so copy the folder when you still need it. `--timing` also checks that the words wait for the picture. The follow-up round is a page of its own, so play it too: `npm run play -- <lesson> /follow/<lesson>`. A path such as `/words` works in the same way. Without a name, it plays all lessons |

A check that you did by hand twice belongs into one of these commands.

**Measurements** use a small model on the own machine, in Ollama: `qwen3.5:2b` for answers and `embeddinggemma` for embeddings. Start Ollama for the measurement, and stop it after it. Nobody measures with a paid service. Each script in `scripts/` writes a file in `src/data/`, and says in its first lines how to run it. It keeps the answers of the model in that file, and asks the model again only with `--ask`. So everybody can run it with Ollama off and get the same file. Large downloads go to `~/.cache/plainly-measure/<name>/`.

The agent lessons are the exception: their raw answers are not in the repo. `scripts/agents_runs/README.md` says how to repeat those runs in the shop of `scripts/agents_shop/`, and where their measure scripts read the answers.
