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
- **Motion:** only as an answer to the reader. A new box grows in, its line is drawn, and text fades for 150 to 250 ms. No motion on page load. Reduced motion shows the end state.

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
- **Start of a lesson:** the interview question, large. "Try it first. A rough answer is fine." with a text box, and a second button "I don't know yet". Fill in the day 0 answer when there is one.
- **End of a lesson:** the same question, with no diagram. The reader writes an answer. Then the parts of a strong answer appear next to the reader's own text, and they tick what they said, for the start answer too if there was one. Then the two follow-up questions, each with a hidden answer. Then "Practise this with AI" with links that open ChatGPT or Claude (`src/lib/ask.ts`) and a copy button. Last: before and after side by side, the day when the question comes back, the links to go deeper, and the next lesson.

## The diagram
It is the memory of the course, so it must be beautiful and steady. Each box has a fixed place, and boxes never jump. Lines connect each visible box to the next visible one. `focus` marks one box, and the panel below looks inside it. Notes sit under a box in small text with their tone.

## Other pages
- **Top bar:** the name, Today, Drills, Build, Words, and a search button that shows ⌘K.
- **Today:** one clear next step with one main button. Then the readiness number with the goal line at 70, this week's plan, and the chapter as a path of lessons. Later chapters are named honestly as "not written yet".
- Every empty page says what to do next.
- Every page works at 375 px width, but the laptop comes first.

## Readiness
Only cold answers count: the first answer before a lesson, or an answer on the day a question comes back. An answer right after a lesson does not count, and the page says why. With one chapter written, the highest score is 50, and the page says that too.
