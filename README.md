# Plainly

Learn how AI apps work, in plain words, and get ready for the interview.

**Open the site: [learnplainly.vercel.app](https://learnplainly.vercel.app)**

Plainly is a free site for developers with 1 to 4 years of experience who are new to AI. Each lesson starts with a real interview question. It shows one idea at a time with pictures, checks it with a question, and ends with an answer that you can say out loud.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/lesson-dark.png">
  <img alt="A lesson: the text at the left, and a map of help pages at the right" src="docs/images/lesson-light.png">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/course-dark.png">
  <img alt="The course page: the next lesson, the list of lessons, and the study week" src="docs/images/course-light.png">
</picture>

## What is in it

- **Lessons** with pictures and questions. After a lesson, a follow-up round asks three harder questions, as an interviewer does.
- **Questions that come back.** A finished lesson returns some days later with new cases, so you see what you remember.
- **Drills**: find a bug, read a log, work out a cost, defend a choice, explain an idea, or write Python in the browser.
- **Projects** that you build on your own computer, with data to download.
- **Words**: every term on the site, explained in plain words.

Six chapters are planned. The first one, "Finding the right page" (RAG and search), is ready with 8 lessons. [`docs/SYLLABUS.md`](docs/SYLLABUS.md) has the full plan.

There are no accounts, no server and no AI calls. Your progress stays in your browser, and you can export it as a file.

## Run it

You need Node 22.12 or newer.

```sh
npm install
npm run dev        # http://localhost:4801
```

| Command | What it does |
|---|---|
| `npm test` | Runs all tests |
| `npm run typecheck` | Checks the types |
| `npm run build` | Checks the types and writes the site to `dist` |
| `npm run preview` | Shows the built site on http://localhost:4802, with the same headers as the real host |

### Publish it

A push to `main` publishes the site. Vercel runs the tests and the build first, and when one of them fails, the old version stays online. A push to another branch makes a private preview with its own address.

To go back to an earlier version, choose it in the Vercel project `learnplainly` and press Promote, or run `vercel rollback`.

`npm run build` empties the folder `dist` first.

## Where things are

| Folder | What is in it |
|---|---|
| `src/content` | All teaching text: lessons, cases, drills, projects and words |
| `src/lesson` | The lesson screen, and the pictures in `scenes` |
| `src/data` | Measured results that the lessons show |
| `src/views` | One file for each kind of page |
| `src/lib` | Saved progress, addresses, theme and search results |
| `public/takehome` | The example help centre and the test questions |
| `scripts` | The measurements, the example data and the images |

It is built with React, TypeScript, Vite, Tailwind CSS and shadcn/ui.

## Where the numbers come from

The lessons show real results, not invented ones. The scripts in `scripts` ran small models on one computer and saved what came out in `src/data`. An example that is made up says so. [`docs/SOURCES.md`](docs/SOURCES.md) says where the facts come from.

You need the scripts only to measure again. The first lines of each script say what it needs, such as [Ollama](https://ollama.com) with `embeddinggemma`.

## Before you change something

- The interface: [`docs/DESIGN.md`](docs/DESIGN.md)
- A lesson: [`docs/TEACHING.md`](docs/TEACHING.md)
- The rules for all code: [`CLAUDE.md`](CLAUDE.md)
