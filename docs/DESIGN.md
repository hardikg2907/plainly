# Design

The reader is a developer on a laptop, often tired, after work. The site must feel calm, clear and a little addictive: one question, one answer, one new part in the diagram.

`docs/reference/lesson-sketch.html` is the approved direction for look and mood. The real site improves on it: a wide laptop layout, more help for beginners, better type.

## Look
- **Mood:** warm paper, black ink, a lot of space. Nothing blinks or begs for attention. Not a dashboard, not a card grid, not a default shadcn template.
- **Colour means something.** Ink is for text and main buttons. Blue is always vector search, amber is always keyword search, green is right, red is wrong. Do not use these four for decoration.

| Token | Light | Dark |
|---|---|---|
| background | `#f8f7f3` | `#1a1916` |
| foreground, primary | `#23211c` | `#ece9e0` |
| muted-foreground | `#66635a` | `#aaa598` |
| border | `#dcd9cf` | `#403d35` |
| card, popover | `#ffffff` | `#24221e`, `#2a2823` |
| meaning / meaning-soft | `#1a6e8a` / `#dcedf2` | `#6fbfdb` / `#17343f` |
| keyword / keyword-soft | `#a8640a` / `#f8e8cc` | `#dd9d3f` / `#46320f` |
| good / good-soft | `#23724a` / `#deefe4` | `#6fc59a` / `#1b3728` |
| bad / bad-soft | `#b23a2c` / `#f8e3df` | `#f08f80` / `#47231d` |

- **Dark mode:** the site follows the computer, and a button in the top bar changes it. Dark is warm paper at night, not blue-black. Every colour is a token with a light and a dark value in `src/index.css`. Never write a fixed colour in a component.
- **Type:** Source Serif 4 for questions, teaching text and big numbers. Instrument Sans for buttons, labels and navigation. JetBrains Mono for code only. Questions are 28 to 32 px on a laptop, teaching text is 19 to 20 px with a line height of 1.6, and labels are 14 to 15 px. No line is longer than 65 characters.
- **Shape:** Diagram boxes 10 px, buttons fully round, inputs a single line under the text. Shadows only on things that float: dialogs, popovers, the search box.
- **Motion explains or confirms. It never decorates.**
  - Explains: in a lesson, the picture moves together with the words. One movement takes 300 to 700 ms, and a whole beat stays under 2.5 seconds.
  - Confirms: a press, a tick, a saved answer or a new score reacts within 100 ms and settles within 250 ms.
  - Pages change with a short, quiet transition, never longer than 200 ms.
  - The reader is never made to wait. Enter jumps to the end of a movement, and Continue always works.
  - Things ease out when they arrive. Nothing bounces, loops or blinks.
  - Animate only `transform`, `opacity` and line drawing, so it stays smooth on a slow laptop.
  - Reduced motion shows the end state of each beat, and the lesson still makes sense.

## Lesson screen
No site navigation, so nothing distracts. A slim top bar has a close button, the lesson title, a progress line and a quiet "Hint" link.

```
┌──────────────────────────────────────────────────────────────┐
│ ×   Text as points   ━━━━━━━━━━───────────────        Hint   │
├───────────────────────────┬──────────────────────────────────┤
│  Teaching text (serif)    │   The diagram that grows         │
│                           │   [Question]─[Search]─[Prompt]…  │
│  The question, large      │                                  │
│                           ├──────────────────────────────────┤
│  ( option )               │   The panel: a close look at the │
│  ( option )               │   part that the diagram marks    │
│                           │                                  │
│  ‹ Back        So far (3) │                                  │
└───────────────────────────┴──────────────────────────────────┘
```

- Left column about 44%, right column about 56%, and the page fits a 1280 × 720 window without scrolling for most steps. Below 900 px the diagram moves above the text.
- **One step at a time.** After an answer, the options give way to the explanation, and the main button is "Continue". Mark a wrong choice kindly: "Not quite." and then the reason. A wrong answer never blocks the reader.
- **Keyboard:** 1 to 4 choose, Enter continues, Backspace or the left arrow goes back, H shows the hint. Do not catch keys while the reader types.
- **Words:** `[[id|text]]` has a dotted underline and opens a small popover with the meaning from `words.ts`. This is the main help for a reader who feels lost.
- **So far** opens a short list of the `keep` lines of finished steps.
- **Beats:** in a "show" step, the new sentence appears under the earlier ones, and the earlier ones turn quiet. Small dots show how many beats are left. Back goes one beat back. A quiet "Play again" sits on the picture.
- **Start and end of a lesson:** as `docs/TEACHING.md` says. The start has nothing to type. The end shows the outline, takes a spoken or a written answer, and puts the strong answer next to it with the chat links (`src/lib/ask.ts`). Then come the three cases, one at a time, in the same form as the questions in the lesson. The last screen says what is new, that it is saved in this browser, and when the question comes back. After that come the two follow-up questions with hidden answers, the links to go deeper with the sources closed under them, and the next lesson.
- **A finished lesson opens on what the reader has.** It never starts from zero again. The page shows the full diagram, the main point of each part, the reader's own answer next to the strong one, and the day when the question comes back. Each main point opens its part of the lesson. On the day when the question is due, the diagram, the main points and the strong answer stay closed until the reader has answered. "Play the lesson again" is there, but it is not the main button.
- **Nothing is lost.** Everything is saved as it happens: each step, the words in the answer box, and each marked case. The lesson is done when the third case is answered. No progress waits for a last button.

## The diagram
It is the memory of the course, so it must be beautiful and steady. Each box has a fixed place, and boxes never jump. Lines connect each visible box to the next visible one. `focus` marks one box, and the panel below looks inside it. Notes sit under a box in small text with their tone.

## Other pages
- **First visit:** what the site is, one button that opens the first lesson, and one small picture that plays once and shows how a lesson looks. No questions, no setup.
- **Top bar:** the name, Today, Drills, Build, Words, a search button that shows ⌘K, and the theme button.
- **Today:** one clear next step with one main button. Then the readiness number with the goal line at 70, this week's plan, and the chapter as a path of lessons. Later chapters are named honestly as "not written yet".
- Every empty page says what to do next.
- Every page works at 375 px width, but the laptop comes first.

## Readiness
The score starts at 0. It counts the three cases that the reader answered on the newest day when the question came back, so it can also fall a little after a weak day. All three right means "remembered", and the question waits longer. Otherwise it comes back tomorrow with other cases. The page then says when the question returns, and never blames the reader. Cases right after a lesson do not count, and the page says why. A finished lesson must still show at once: the number of finished lessons grows on the same day, and it stands above the score, so 0 never looks like lost progress. Each question moves through three states: not finished yet, lesson finished, remembered. The page always shows the next thing that raises the score.

The number of questions grows with the chapters, so the text and the highest score are always computed, never typed.
