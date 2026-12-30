# Design

The reader is a developer on a laptop, often tired, after work. The site must look like a professional tool that they trust: classic, calm and exact. It gets its character from two things, and both mean something: the strong blue, which holds the first page and the next step, and the drawings, which show and move the idea of each lesson.

The pictures in `docs/reference/` show the approved look of a lesson: `lesson-light.png`, `lesson-dark.png`. The HTML files next to them hold the measurements at the full size, 100%. The text in them is an example, and their typeface is an older one.

**Leave out what every generated page has:** a small label over a heading, one coloured or italic word in a title, a row of equal cards with an icon in a tinted square, a coloured edge at the left of a box, a clock or a sparkle next to plain text, gradients, glows and glass, parts that fade in while the reader scrolls, cards that lift under the pointer, and numbers such as “01” where nothing has an order. A sign, a line or a box stays only when the page is less clear without it.

## Three rules above all others
1. **One thing stands out on each screen.** Blue marks the next step and the reader's place. Green with a check mark means finished. Nothing else is filled with either.
2. **The reader always knows where they are.** The whole course, the finished part and the current lesson are visible on every page outside a lesson, in the side menu. The first page shows them in its picture. Inside a lesson, the part and the number of parts are visible.
3. **Nobody has to guess.** A control looks like a control. A place to write looks like a box. A button says what happens when you press it.

## Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| background | `#ffffff` | `#0e1117` | page |
| sidebar | `#f5f6f8` | `#0a0d12` | side menu |
| panel | `#f7f8fa` | `#141922` | the picture side of a lesson |
| popover | `#ffffff` | `#181d27` | things that float |
| foreground | `#0e1422` | `#eef1f7` | text |
| muted-foreground | `#596275` | `#98a2b5` | second line, labels |
| border | `#e2e5eb` | `#242a36` | hairlines |
| control-border | `#868fa1` | `#667188` | edge of an input, an option or a checkbox |
| primary | `#1f4fe6` | `#3a66f5` | the main button, with white text |
| primary-ink | `#1b45cc` | `#8fadff` | accent text, links, active icons |
| primary-soft | `#eef3ff` | `#172342` | the current row, the chosen option |
| hero | `#1f4fe6` | `#1c41c8` | the first page and the field with the next step: the blue of the logo. Text `#ffffff`, second line `#dbe4ff` / `#ccd8ff`, a white button with the text `#1b45cc`, thin lines `#a8bdff` / `#93abfa`, marked part white |
| meaning / meaning-soft | `#0c6f78` / `#dcf0f1` | `#58c4cb` / `#11343a` | always vector search |
| keyword / keyword-soft | `#865008` / `#f8e8cc` | `#e9b25f` / `#46320f` | always keyword search |
| good / good-soft | `#177a4c` / `#e2f3ea` | `#5fd09a` / `#15352a` | right, finished |
| flame | `#d9731a` | `#f59a45` | the flame and today's tick, only when today is a study day |
| bad / bad-soft | `#c2362b` / `#fbe9e6` | `#ff8a7a` / `#45211e` | wrong, too much |

- Orange belongs to the study day alone: the moment, the lit flame in the side menu and the calendar. Never use it for a warning, a button or decoration.
- Vector search is teal, so nobody mistakes it for the accent.
- The site follows the computer, and a button changes it. Every colour is a token with two values in `src/index.css`. Never write a fixed colour in a component.
- Text contrast is at least 4.5 to 1. The edge of a control is at least 3 to 1. Colour is never the only sign.

## Size of the site
One line at the top of `src/index.css` sets the size of the whole site: the root font size is 90% from 900 px width, and 100% below it. The two lines after it set 95% for a phone with less than 800 px of height and 90% for one with less than 750 px, so that a thought fits without scrolling. A text field stays at 16 px there, because an iPhone zooms in on a smaller one. All sizes are written in rem, never in px, so this line changes text, boxes, spaces, icons and drawings together, and the reader's own font size in the browser still works.

- Lines of 1 to 2 px, outlines and movements stay in px. A test fails when a font size in px is added.
- A drawing that is laid out from numbers gets its room from `useRoom` in `src/lesson/use-room.ts`, in units of 1/16 rem.
- Text never goes below 13 px on a laptop. A click target is at least 24 px, and a main button at least 40 px high.
- The root font size does not change media queries, so they hold real px. The laptop starts at 900 px. A window up to 779 px high gets a lower diagram and smaller lesson text, so the closer look fits. `SHORT` in `src/lib/media.ts`, `short` in `src/index.css` and `lesson.css` hold the same line.
- The px values below are the sizes on a laptop.

## Type
Atkinson Hyperlegible Next for everything, JetBrains Mono for code only. Atkinson was made so that no letter looks like another one: the I of “AI” has its bars, and the zero has a slash. Its weights go from 200 to 800. Numbers that stand under each other use tabular figures.

| Role | rem | On a laptop | Weight |
|---|---|---|---|
| First words of the site | 4.25 | 61.2 px | 700, tracking -0.035em, line 1 |
| Result of a lesson | 2.75 | 39.6 px | 700, tracking -0.028em, line 1.12 |
| Title over a thought | 1.25 | 18 px | 600, muted |
| Next step title | 3.25 | 46.8 px | 700. In a lesson 2.125 |
| Page title | 2 | 28.8 px | 700 |
| Section title | 1.375 | 19.8 px | 600 |
| Row title | 1.0625 | 15.3 px | 600 |
| Body | 1 | 14.4 px | 400 |
| Teaching text | 1.25 | 18 px | 400, line 1.58. A thought is 1.625 rem, 23.4 px / 400 in full ink, line 1.5 |
| Second line, label | 0.9375 | 13.5 px | 400 or 500 |
| Smallest | 0.875, never under 13 px | 13 px | 400 |

- A heading is always larger or heavier than the text under it.
- Two weights do the work: 400 to read, 600 or 700 to find. No all-caps labels, no serif, no italic for decoration.
- No line is longer than 65 characters.

## Shape and space
- Corners: 0.5 rem (7 px) for buttons, inputs and boxes, 0.625 to 0.75 rem (9 to 11 px) for panels. No pills, except a small count badge.
- Hairlines separate things. Shadows only under things that float: dialogs, popovers, the search box.
- Space inside a group is smaller than space between groups. Steps of 0.25 rem.
- The content fills the window well. No screen leaves its lower half empty at 1440 × 900 while the content sits at the top: centre it, or make the picture larger.

## Logo
One point that opens into two paths, white on a `primary` square with round corners. `src/components/logo.tsx` draws it in the menu, and `scripts/draw_images.mjs` draws the icon files and the share picture. Only the owner changes the logo.

## Icons
Lucide, 1.125 to 1.375 rem (16 to 20 px), line width about 1.8. An icon replaces text when its meaning is common, and it always has the same meaning.

| Icon | Meaning | Text next to it |
|---|---|---|
| `map`, `target`, `messages-square`, `book-a`, `chart-line` | Course, Practice, Interview, Words, Progress | yes, always |
| `circle-check`, progress ring | finished, started. What is not started has no sign | no |
| `rotate-ccw` | a question is back | "Back today" in lists |
| `brain` | remembered | the number |
| `flame` | study days in a row | "3 days" |
| `play` | start or continue | "Continue" |
| `lightbulb`, `list`, `x`, `arrow-left` | hint, parts of the lesson, close, back | no |
| `corner-down-left` | the Enter key works here | on the main button |
| `search`, `moon` / `sun`, `settings` (a gear) | search, theme, settings | no |
| `log-in`, `log-out` | sign in and sign out, in the search only | yes, always |

- A button with only an icon is at least 2.5 × 2.5 rem (36 × 36 px, and 40 × 40 px on a phone), has an `aria-label`, and shows its name and its key in a tooltip on hover and on focus.
- Never use an icon alone for something that the reader meets only once.

## Drawings
Each lesson has one small line drawing of its own idea, in `src/components/figures/<id>.tsx`: bars for the next word, a page that feeds an answer, points on a map, a page in pieces, two lists that join, a line that rises. One line width, one marked part in the accent colour. It is 2.75 rem (40 px) in lists. The course page and the next step show a large and more detailed one. It takes its colours from where it stands: `.on-hero` on the blue field, `.on-paper` on the page. Drawings are technical and quiet: no faces, no mascots, no scenes.

**A drawing moves once, and the movement is the idea of the lesson:** a page falls apart into chunks, two lists join, a slider moves until the right bar is the highest. A figure exports its `moves` next to `large`, as data: a selector, the keyframes and a time (`src/components/move.ts`). No two lessons move in the same way. A figure without `moves` stands still. It plays under the pointer and on keyboard focus. With reduced motion nothing plays, so the still drawing must be clear alone.

## The frame
A side menu, 18 rem (259 px) wide, on every page outside a lesson, except the first page:
- The name.
- **Course, Practice, Interview, Words, Progress**, with an icon and a word. Practice shows a badge with the number of drills that are ready.
- **Chapters:** every chapter of the course. A written one has "3/6", and a ring when it is started. A chapter that is not written yet has only its name, and its tooltip says "Planned".
- At the bottom: study days in a row, theme, settings. The flame is grey until today counts, and then it is lit. A click opens the calendar on Progress.

The search box stands under the name and shows its keys, and ⌘K opens it from everywhere. A button next to the name closes the side menu to a strip of icons, 4.25 rem (61 px) wide, ⌘B does the same, and the site remembers it. Below 900 px the side menu becomes a drawer behind a menu button, with the name and a search icon in a top bar. Use the shadcn parts for the side menu, drawer, tooltip and dialogs.

## First page
`/` is the same page for everyone, on the blue field, with its own menu at the top and no side menu. It says what the site is, shows the whole course as one picture, and has **one button**. Only two things depend on the reader: the text of the button ("Start the first lesson", "Continue with Chunking", "Open the course") and the finished layers in the picture.

- **The picture** has one step for each chapter of the course, also for the planned ones. Each step stands on the one before it, and one thin layer is one lesson. Layers of written lessons are lighter, and finished ones are white. The counts come from the content, so a new chapter shows by itself.
- **On each step stands one object that shows what the chapter is about:** a lens over pages for search, a network in a glass cube for the internals of a model, a prompt and its JSON reply, a checklist with marks for evaluation, a model that goes around its tools for agents, servers with a monitor for production, and the parts joined for the complete system. They stand in `src/home/pictures.tsx`. A new chapter needs a new object, and its movement must show what the chapter teaches.
- **The ball** goes up the steps once and each object plays as it arrives. The tour stops as soon as the reader points at a step or moves the focus to one, and it never starts again. After that, the reader chooses a step, and its name, lessons and link show at the left.
- **Below 1100 px** the picture becomes a list of the chapters.
- **How a lesson works** shows four real screens of a lesson. **Why does an AI app give a wrong answer?** is a switch: 50 recorded answers move to other columns when the model gets the right page. The numbers come from `src/data/model.json`.

## Course page
`/course`, and `/chapter/` with an id for each other chapter.
```
┌───────────────┬──────────────────────────────────────────────────────┐
│ Plainly    ◧  │ ┌──────────────────────────────────────────────────┐ │
│ ⌕ Search  ⌘K  │ │ Chunking                       large drawing     │ │
│ ▣ Course      │ │ Cut pages into chunks …                          │ │
│   Practice  2 │ │ [Continue]   Lesson 4 of 10                      │ │
│   Words       │ └──────────────────────────────────────────────────┘ │
│   Progress    │  Back today: the question         3 study days       │
│ Chapters      │  [Answer, 2 min]                  ✓ ○ ○ ○ ○ ○ ○      │
│ Search   4/10 │                                                      │
│ LLM …     0/5 │  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│ Agents        │  │ finished✓│  │ finished✓│  │ drawing  │            │
│ ♨ 3 days  ☾ ⚙ │  How LLMs …    RAG           Embeddings              │
└───────────────┴──────────────────────────────────────────────────────┘
```
- **The blue panel** stands at the top of Course, Practice and Interview, and holds only the next step, with one button. Two other pages use it: a planned chapter and Progress. On the course page this is the next or half-finished lesson. When all lessons are finished, it is the question that is back, then a drill, then the project. Use `next` of `Page`.
- **The lessons** stand as drawings, three in a row, with the title, the time or the state, and the plain line. The whole plate is a link. **A finished lesson turns green** and has a large check mark. The current one is blue. The last plate leads to the drills and the project of the chapter, because practice belongs to a chapter. On a phone the drawings are small and stand at the side.
- **Under the pointer** a drawing plays its movement once. Nothing lifts or glows.
- **Back today:** the question that is due and a button. When nothing is due, one line says which day the next question comes back.
- **Study days:** the seven days of this week, the finished ones ticked and today marked. The card is a link to the calendar on Progress. A due question always stands on its real day. The page never says "free day" when something is due.
- **Another chapter** in the side menu opens the same page for that chapter. A planned chapter says that it is planned, what the reader will build at its end, and which questions they will be able to answer. It has no date. On the blue panel stands the object of the chapter from the first page, on one thick layer for each lesson (`src/home/stack.tsx`). Pointing at a lesson in the list lights its layer. Its texts stand in `src/content/planned.ts`, and the first page does not load them.
- **A new reader** sees the same page. The panel holds the first lesson of the chapter that is open. The parts "Back today" and "Your week" come with the first lesson.

## The two counts
There is no score from 0 to 100, and no goal that the reader can't reach today.
- **Finished:** lessons done, out of the lessons that are written.
- **Remembered:** questions where the reader got all three cases right on a return day. It can fall when a question comes back and goes wrong.

## Practice
One page, `/practice`, holds the hands-on work: the drills that find a bug, read a log or work out numbers, and the projects of each chapter. Each entry has the same row as a lesson: title, one line, time, state. A drill that waits for a lesson says which one: "After: Embeddings and vector search". A project says "After all 8 lessons". The page suggests one drill at the top. The old addresses `/drills` and `/build` still work.

On the page of a project, “Your project” stands under the must-haves: one box for a link to the reader’s own work. After saving, the address stands there with “Open”, “Change” and “Remove”. The site takes only `https` addresses and loads nothing from them.

## Interview
Talking about the work is one section of its own, not the frame of the course.

- **`/interview`** lists for each chapter one question for each lesson, with "Not tried", "Tried" or "Follow-up done", and then the drills for talking, choosing and design. The panel at the top offers one next step. These drills keep their address under `/drills`, and the menu and the way back lead to Interview.
- **`/interview/` and the id of a question** has no side menu, like a lesson. First the question and a large answer box, with "Cover these points" at the right. The reader ticks a point when they have said it. The site never ticks one by itself, because it does not judge the answer. The ticks are saved with the words. Then the reader's words next to the strong answer, with the chat links, and the main button to the follow-up round. It is open without a finished lesson, and then one line names the lesson that explains it. On the day when the question is back, the strong answer stays hidden. The words are saved in `drafts` under `i-` and the id.
- A held or a second Enter never compares and goes on at once.

## Progress
One page, `/progress`, answers one question: am I getting better?
1. The course on the blue panel: the two counts, and each written chapter with one layer for each lesson. A pale layer is finished, and a white one is remembered. The colours stand next to the counts, and the list below says the same in words.
2. The study days, and next to them the questions that come back, with their day. From the first return day, a line shows the remembered questions day by day.
3. The projects with a link of the reader. Without a link, this part is not there.
4. Every question with its state, the last result and the next day. Opening one shows the first answer next to the newest one.
5. Saved progress: export, import and start over, for everything that the reader wrote. With the login, also the account (see Account).

The old address `/readiness` still works.

## Words
One page, `/words`, holds every term, in groups by their first letter. A row of letters jumps to a group and stays in view on a laptop. Each word shows the small drawing and the name of the lesson that first uses it.

## The basics
A reader knows these from every good app, so they must never have to ask for them. Try each one in a browser before a change is finished.

**Finding the way**
- Every page below a main page starts with a link back, such as "← Practice" (`src/components/back.tsx`). Esc does the same, but not from the code box. The check also has "Later", which leaves the question due.
- Back in the browser returns to the page and to the same place in it.
- Each screen has one way out that is always visible, and Esc does the same: a lesson, a drill, a dialog, a popover.
- A lesson has a list of its parts, and a click opens a part that the reader has seen. The segments of the bar do the same. The next and the previous lesson are in this list.
- The menu, the theme and the last place stay as the reader left them.

**Finding out what is possible**
- `?` opens the list of the keys that work on this page, but not while the reader types. The settings and the search lead to it too. A new key goes into `keysFor` in `src/frame/keys.tsx`.
- The search also finds actions: change the theme, turn sounds on or off, open the settings, close the menu, export the progress, show the keys. A follow-up round is found by "follow-up" or by the title of its lesson, while it is open. The search starts with the reader’s own next step, and an icon shows the kind of each result.
- The settings have a gear and the name "Settings": theme (as the computer, light, dark), sounds, study days, saved progress, keys.
- Each number or sign that is not clear by itself explains itself on hover, on focus and on a tap, such as "remembered" and the days in a row. Use `Explain` in `src/components/explain.tsx`.
- A long list has filters with their counts: by kind, and "Ready for you". The counts hold only what has a row. What is ready stands first, and what is done stands last. The choice stays while the site is open, and an empty list says what makes a drill ready.

**Knowing what happened**
- Each action answers at once, at the place of the click or in a short message at the lower edge: copied, exported, imported, saved. On a laptop the message stands at the right, so it covers no button. Use `notify` in `src/lib/notice.ts`, with an undo when something was deleted.
- What deletes something asks first, or can be undone for a few seconds.
- Something that takes longer than half a second shows that it works. A failure says what to do next.
- Text is readable at once. A movement never hides it for longer than 200 ms.

## Lesson screen
No side menu, so nothing distracts. Top bar 4 rem (58 px), the lesson, then a bottom bar 5.25 rem (76 px) that never moves.

- **Top bar:** close, the lesson title, one segment for each part and "3 of 7", then the system, what you have read, and theme. The parts are: each idea with its question, the whole picture, each build, the three cases. A lesson with a place to stop shows two named groups, "The idea" and "How it works". On a phone only the gap between the groups stays, so the picture keeps its room. The bar is full only when the lesson is done. The segment of a build fills with its small parts, and the segment of a skipped build stays pale.
- **A thought:** the words on the left, up to 37.5 rem (540 px), and the picture on the right, on the panel colour. The title is small and quiet, and the thought is the largest text. The words always start at the same height, so the eye never searches for them. The picture may use the whole height, and it may also leave space empty.
- **One mark in a thought:** all words have weight 400, and one phrase may have 700. A calculation on its own line shows its result in 700. `src/lesson/show.tsx` finds such a line by itself.
- **A question** with a situation has two sizes: the situation is text to read, and only the question is large and bold. `AskText` finds the split by itself, so the content stays one text. Lessons, cases, rounds and the interview use it.
- **Watch, then read:** a press takes the old words away and starts the picture. When the picture stands still, the new words fade in at their place. They never glide. Enter or a click during a movement jumps to its end.
- **On a phone** the picture is always above the words. The words stay above the bottom bar, and the picture takes the rest. When a picture is taller than its place, the part that the thought is about has `data-now` and scrolls into view. After an answer, the picture of a question leaves, and the explanation takes its place. It stays when it shows the answer. Write a question so that it, the longest wrong answer and the explanation fit on a screen of 375 × 667 px. A new phone also has only about that much between the bars of its browser.
- **In a window up to 520 px high**, such as a phone on its side, the words and the picture stand next to each other. Below 600 px width the words come first and the picture follows. The words of a thought must be in view without scrolling, and the picture may scroll.
- **The whole picture** takes the full width: the diagram, a card under the active box, and one sentence.
- **Bottom bar:** one main button with the Enter sign. It starts where the text starts and says "Continue" while the lesson teaches. Back stands in the margin at its left, so the main button never moves. On a phone the main button takes the rest of the width.
- **One step at a time.** After an answer, the options give way to the explanation, and the main button is "Continue". Mark a wrong choice kindly: "Not quite." and then the reason. A wrong answer never blocks the reader.
- **A question** stands alone in one column in the middle. It has a picture only when the reader needs it to answer. The options have a visible edge, a number key at the left and a hover state. The hint sits directly under them.
- **Put in order:** an open line shows a letter as its key, and a chosen one shows its place as "1st", so the two never look alike. The answer is one list in the right order. Each line says "you had this" or "you had it at 2".
- **"Look at the picture again"** opens the thoughts of this idea over the question. The reader goes through them at their own speed and comes back to the same place.
- **Back** goes one thought back and shows it at its end. A replay icon sits on the picture.
- **What you have read** is a panel from the right with every part of the lesson. The part on screen lists the thoughts that the reader has read, and each one leads back to it. A finished part shows its `keep` line. A part that the reader has not seen yet is closed.
- **The system** opens the diagram at any time, with the box that this part is about.
- **Words:** `[[id|text]]` has a dotted underline and opens a small popover below the word. When there is no room below, it opens above the text, straight over its word. It never covers the title or the close button.
- **Keyboard:** 1 to 4 choose, A to D put in order, Enter continues, Backspace or the left arrow goes back, H shows the hint. In a gap, Enter checks the answer and Tab goes to the next gap. In the editor, Enter writes a line and Cmd or Ctrl with Enter runs the tests. Do not catch other keys while the reader types. In a number question, a digit goes into the field, also when the field has no focus.
- **The start:** the drawing of the lesson plays its movement once. Next to it stand the title, the line, "You will understand", "You will build" when the lesson has a build, and the time. A lesson with a place to stop gives the time for each half.
- **A place to stop** is a calm screen with a check mark, a title and a few sentences. "Continue: how it works" is the main button, and "Stop here for today" leads to the course. The lesson already counts from the next step, so a reader who comes back starts there.
- **A guess** has one line under the question: "Make a guess. There is no wrong answer here." After it stand "You guessed" and "The result", also when both are the same. The signs and the sound are neutral.
- **A build** has 3 to 5 small parts, for a reader who has never seen Python. Each part is one screen with real code, and only the idea is missing. The reader fills a gap and never starts with an empty editor.
- **A part:** the count ("Part 1 of 4"), the title, the question and "What the Python means" are on the left. The code is on the right, and each gap is a text field in its line. All empty gaps have the same width, so the width gives nothing away. The code is one box from top to bottom: the given code, the earlier parts with the reader's answers in them, and then the new part. What stands above the new part is quieter, has a label such as "Given" or "Part 1", and nothing in it takes the focus. The page opens at the new part, and the last lines above it still show. A long line goes on under itself with a deeper indent, so no code is hidden at the side. The first gap has the focus; on a touch screen the title has it, because the keyboard would cover the question. On a phone, the earlier code stands above the question, one scroll up, so that the question and its gap share the screen.
- **Checking a part:** "Check" or Enter runs the code of all parts up to this one, and every answer that passes the tests is right. After "Not quite." comes what came out and what should come out. A mistake of Python comes in plain words first, with the message of Python small under it. The text stays in the gap. "Show a hint" is there from the start, and "Show me" after the first try. It fills the gap and says why. The result has its room before it shows.
- **The finished code** comes after the last part: all parts in one editor, with one line that uses them. "Run it" shows what it prints, and then the text says what that means. "Write it all without help" is quiet and opens the whole task. A reader who knows Python can go there from the first part, and the way back is always there.
- **Buttons that try something** stand under the finished code when a build has `tries`. A press changes the last line and runs it at once, so the reader sees which line belongs to the result. They may still type their own line. When only stored inputs work, one sentence says so, and `miss` explains the error in plain words.
- **"Run it on your own computer"** is a closed part after the finished code, for a build with `own`. It has numbered steps, a copy button for each command and each program, and the program itself is closed under "Read the code". It never holds the lesson back, and it does not count as part of the build.
- **The whole task**, and a build without parts: the task is on the left, and the editor and the tests are on the right. The task stays in view while the results get longer. After a run that fails, the page moves only so far that the result shows, so the code stays next to it. On a phone they stand under each other. The given code stands above the editor in the same box, and the editor has the label "Your code: you can change it". Each test says first why it is there. The main button is "Run the tests" until the tests pass or the solution is open, and then it is "Continue".
- **"Skip for now"** is there until the build is done. A skipped build is not done, and the lesson says "Not built yet" with a way back. A build with help counts as done, and the last screen says how many parts had help.
- **When our part of a build fails** (Python, the data, the code that we give), the text says that it is not the reader's mistake, and "Try again" stands next to it.
- **Python** starts one step before the build, so it is ready when the reader needs it. It stops when the reader leaves the build.
- **Done:** the result is the largest thing on the screen, then what the reader built, and the button for the next lesson, visible without scrolling. Then come the day when the question returns, "Go further", the closed sources, the words, and one quiet link to practise the question in an interview.
- **A finished lesson opens on what the reader has:** the main points, what they built and the return day. Each main point looks like a link and opens its part. On the day when the question is due, the diagram and the main points stay closed until the reader has answered.
- **Nothing is lost.** Each step (by its name, so a lesson can change), the text in each gap, the code of a build and each answered case are saved as they happen. The lesson is done when the third case is answered.

## Follow-up round
The same screen as a lesson, because the same conversation goes on. Its address is `/follow/` and the id of the lesson. The bar has one segment for each of the three questions.

- **Left:** the reply that the question digs into, then "The interviewer asks" and the question, the largest text. The label over the reply says who spoke: "Your answer so far" at the first question, "You said" when the reader chose the strong reply, and "A strong reply" when not.
- **A fact comes before the replies.** It stands under the question with its picture at the right. Then it turns quiet, and the three replies appear under it.
- **Right:** the picture of the fact. A question without a fact stands alone, like a question in a lesson. After the choice, "How to say it" appears under it with the strong reply in full.
- **Nothing jumps.** The replies, the explanation and "How to say it" keep their room before they show. On a phone they do not, because it has no room to give away.
- **The end:** the three questions with their strong replies, to read out loud or copy, and then the next interview question. "More questions like these" holds the follow-up questions that the round did not ask.
- **First study of the day:** the moment of the study day takes the place of the list at the right. The list stands directly under it, and the main button "Read the three replies" leads there. After a reload the list is at the right again. A round from an earlier day never shows the moment.
- **Keyboard:** 1 to 3 choose, Enter continues, Backspace or the left arrow goes back, Esc closes the round.
- **A code panel** in a round has text of at least 15 px on a wide screen. On a phone it goes from edge to edge, so a line of a log does not scroll.
- **Closed:** before the lesson is finished, and on the day when its question is back. The page says why and leads to the lesson or to the question. No link leads to the round on that day.
- The ways in are the question on the interview page and the search. The close button and Esc lead to `/interview`. The result changes neither "finished" nor "remembered". The browser keeps one result for each day, and the calendar lists it.

## The moment of a study day
The first thing of a day that counts, a lesson, a return question, a drill or a follow-up round, lights the day. It plays on the end screen, next to the result, and never covers the result or the main button. On a phone it stands at the top, and the result comes right under it.

- **What happens:** an outline of the flame, one flash, the fire, the count goes from yesterday to today, and today gets its tick in the week. It takes about three seconds. The reader can go on at once.
- **It grows with the run.** Day 1 is small. Day 5, 10, 25 and 50 each have a richer fire, and after day 50 every 25 days. From day 10 there are side flames, and from day 25 a taller flame with a blue-white heart. All other days look alike. `src/streak/looks.ts` holds the steps.
- **Once a day,** also after a reload, in another tab or after going back. A finished lesson that is opened again does not play it. It plays after a wrong result too, so its words are only about the day.
- **Words stay readable.** All text over the fire has at least 4.5 to 1, and the week is visible without scrolling, also at 375 px width.
- **It never costs the page.** The code loads during the last question or while a drill is open, and only on a day when it will play. Reduced motion shows the finished picture. Without WebGL a plainer fire is drawn, and after a fault there is a still picture.
- **In code:** `useStudyMoment()` gives an end screen the moment, or nothing. `useWarmMoment(last)` prepares it during the last question. Both are in `src/streak/use-moment.tsx`.

## Sounds
A soft tap on a small bar of wood confirms what the reader did. It is a part of the instrument and never a reward.

- **Off for a new reader.** `ON_AT_FIRST` in `src/sound/choice.ts` is the one place for that. The end of the first lesson offers the sounds in one line, only to a reader who has not chosen. The settings, the search ("Turn sounds on") and the key M change them, and turning them on plays one tap.
- **Seven sounds:** choose, right, not quite, next step, a part is done, finished, and the study day. "Right" and "not quite" come 0.11 seconds after the choice, as one touch. "Not quite" is lower and softer, and never a wrong note. "Finished" belongs to a lesson, a round, a return question and a drill.
- **Quiet and short.** A sound that comes often is quieter than one that comes seldom. One small sound plays at a time, and each one is a little different. Going back, opening a part, a hint and a menu are silent.
- **The study day** has the only long sound. The fire tells when each part of its story happens (`onBeat` in `src/streak/fire.ts`), so the sound follows the picture on a slow computer too. With reduced motion, only the last chord plays.
- **Never the only sign.** Whatever a sound says also stands on the screen, and a screen reader says it.
- **It costs nothing when it is off.** `src/sound/wood.ts` makes all sounds with Web Audio, and it loads only when the sounds are on, at the first press of a visit. A sound that would come more than 0.25 seconds late stays away, so the first press can be silent. A hidden tab is silent.
- **In code:** call `sound("next")` or `answered(right)` from `src/sound/play.ts`, in the handler where the result is known, and never in an effect or in a button.
- The choice belongs to the computer, as the theme does. It is not in an export, and "Start over" keeps it.

## The study calendar
It stands at the top of Progress: one month, Monday first, with the run and the best run above it.

- A finished day is filled, a planned day has a ring, today has the accent and a line under the number, and a missed planned day stays quiet. The page never blames.
- A click on a day lists what the reader did on it: lessons, questions with their result, follow-up rounds, drills. The arrow keys move between days, and two buttons change the month.
- The run follows the plan of its time. A change of the study days counts from that day, so it never breaks or mends an earlier run.

## Drills and projects
The page fills the window: the task and its material on the left, the work or the answer on the right, and one column below 900 px. The name, the kind and the minutes stand at the top. A project shows what it builds and its data before the list of must-haves.

## The controls
Use the shadcn parts in `src/components/ui` for a list to choose from, a text box, a table, an accordion, a radio group and a group of toggles. Our own are the options of a question, the order question, the calendar, the code editor, the segments of the bar and the hidden file input, because shadcn has no part that does the same. A part that only one screen needs, such as the select, loads with that screen. A page stays under its limit.

## Measured distance
Pages stand around a question at their real distance: the length of the line is 1 minus the score, times one scale. Only the direction is free. The fan opens to the right, and on a phone downward. A name never lies on a point, a line or another name, and a test checks this for every question and size (`src/lesson/space`).

## The diagram
It is the memory of the course, so it must be exact and steady. It is on the screen when a box is new or changes and in the whole picture, and a button in the top bar opens it at any time. Boxes are 6.5 rem (94 px) high with an icon and a name: Question, Help pages, Search, Prompt, Model, Answer. Each box has a fixed place, and boxes never jump. The box in focus is filled with the accent. A part that is not there yet is a quiet dashed box. Charts have one title, direct labels and no legend when a label can stand at the bar.

## Motion explains or confirms
- **Explains:** in a lesson, the picture moves first and the words come after it. Never two sides at once. One movement takes 300 to 900 ms, and a whole thought stays under 1.5 seconds. The words fade in with `--calm`.
- **Confirms:** a press, a tick, a saved answer or a new count reacts within 100 ms and settles within 250 ms. When a lesson is done, the count goes up by one. The only celebration is the moment of a study day.
- **One place moves at a time**, and that is the place to look at. When one press changes two places, the second waits until the first stands still. Give a message `late` when the same press closes a dialog or changes the page.
- Outside the pictures there is one curve and three lengths, in `src/index.css`. `--quick` (120 ms) is for a press and for what leaves. `--calm` (180 ms) is for what arrives. `--full` (250 ms) is for a bar or a ring that fills. Only the short fade of the page that leaves and the theme change have their own.
- The course page after a lesson shows three things in order: the check mark, the count, the ring of the chapter. Together they take 0.7 seconds, and they show once. `src/progress/seen.ts` remembers what the reader saw. After an import nothing moves except the count.
- A row that is a link has the class `press`: it gets darker at once when the reader presses it. That is a colour, not a movement, so it stays with reduced motion.
- The first tooltip waits 350 ms and fades in. While the reader goes along a row of icons, the next one is there at once.
- Pages change with a short, quiet transition, never longer than 200 ms.
- A click shows at once: the menu marks the new page. When the page needs more than 200 ms, a thin line at the top says so, and after a second a text for screen readers (`src/frame/waiting.tsx`). No spinner.
- The page that the reader asked for loads first. Everything else waits in `src/lib/idle.ts`, one after the other, and stays away on a slow line.
- The reader is never made to wait. Enter and the main button jump to the end of a movement.
- Things ease out when they arrive. Nothing bounces, loops or blinks.
- Animate only `transform`, `opacity` and line drawing. The side menu is the one exception: it changes its width, because the page beside it needs the room. Reduced motion shows the end state of each thought.

## Every page
- Works at 375 px width, but the laptop comes first.
- An empty page says what to do next.
- Counts and limits are computed from the content, never typed.

## Account
The login is optional, and a build without its keys has none of this (`docs/LOGIN.md`). It is never the blue button, never a dialog that opens by itself, and never stands before a lesson. The side menu has nothing for it.

- **Settings and Progress, "Saved progress":** without an account, one sentence, Google's button and what is saved, with a link to Privacy. With an account, the state in words, "Sign out", "Sign out on all devices" and "Delete my account". The written page keeps the room, and the part arrives with the app.
- **Google's button** is Google's own picture (`public/account/`), one for each theme. Only its size may change.
- **Sign out** asks first, and the first button changes nothing. It sends the work first, and says when it can't. **Delete** asks with a checkbox that keeps the progress in this browser.
- **`/signed-in`** has no side menu. It waits at most 5 seconds, and asks one question only when this browser and the account both have progress.
- **A sign-in that stopped** at a question, or at a closed tab: the part says so, with "Finish signing in" and "Sign out". The questions have "Cancel and sign out". None of these changes the progress in the browser.
- **End of a lesson and of a round:** where the progress is saved, and a quiet link to the settings.
- **Under a box for writing,** nothing in the normal case. A text that another device replaced stands there with "Use this text" and "Remove".
- **The search** finds "Sign in" or "Sign out".
- **Every part of this loads on demand,** and only when the login is on. A state that is fine needs no sign.

## How a page arrives
The build writes one HTML file for each address (`scripts/pages.ts`), so the text shows before any script runs. The app then loads everything that the page needs and replaces the written page in one frame. Nothing that already stood there moves or fades in again (`src/lib/take-over.ts`).

- The written page is for a new reader. The build knows no screen size, no theme, no progress and no date. `STATIC` in `src/lib/static.ts` is true while it writes.
- `public/early.js` runs before the first paint. It sets the saved theme and the menu size, and marks a reader with saved progress. It also keeps a press on a button that comes before the app, and `takeOver` repeats it.
- What depends on progress gets `data-yours`, and what depends on the day gets `data-today`. Both keep their room and stay empty until the app is there. `waits()` in `scripts/pages.ts` says it for a whole page. Never let the state of a new reader show to someone else, not for one frame.
- A view that loads a part later exports `prepare(id)`, which loads that part. Read it with `use()` and `keep()` from `src/lib/load.ts`. A page never shows half of itself.
- A lesson and a drill also hold their whole text in `<noscript>`. `scripts/agents.ts` writes the same text as Markdown, with `llms.txt` and the sitemap. New content appears there by itself.
- No page loads the search results. The build works out every file in `src/content` and every `.data.ts` file, and keeps only their values (`scripts/bake.ts`). A picture that needs a result reads it from such a file. A `.data.ts` file exports values only, and never a function.
- A lesson loads its own text, cases and pictures (`src/lesson/load.tsx`).
- `LIMITS` in `scripts/pages.ts` says how much each kind of page may load. The build stops when a page is far over its limit, and names the files. Normal growth has room, so never cut a text or a picture for a few KB.
