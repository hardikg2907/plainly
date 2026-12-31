# Plainly

Learn how AI apps work, in plain words, and how to build them.

**Open the site: [learnplainly.vercel.app](https://learnplainly.vercel.app)**

Plainly is a free site for developers with 1 to 4 years of experience who are new to AI. Each lesson shows one idea at a time with pictures and checks it with a question. A section of its own practises the answers for a job interview.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <img alt="The first page: seven steps, one for each chapter, with an object on each step that shows its topic" src="docs/images/home-light.png">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/lesson-dark.png">
  <img alt="A lesson: the text at the left, and a map of help pages at the right" src="docs/images/lesson-light.png">
</picture>

## What is in it

- **Lessons** with pictures and questions.
- **Questions that come back.** A finished lesson returns some days later with new cases, so you see what you remember.
- **Practice**: find a bug, read a log, or work out a cost.
- **Interview**: a question for each lesson with a strong answer, a follow-up round of three harder questions, and drills for talking, choosing and design.
- **Projects** that you build on your own computer, with data to download.
- **Words**: every term on the site, explained in plain words.

Seven chapters are planned. Five are ready: "Search and RAG" with 10 lessons, "LLM internals" with 5, "LLM APIs and prompting" with 8, "Evaluation (evals)" with 6, and "Agents" with 9. [`docs/SYLLABUS.md`](docs/SYLLABUS.md) has the full plan.

There are no AI calls, and you need no account. Your progress stays in your browser, and you can export it as a file. The site can also offer a sign-in with Google that saves progress to an account. It is off unless its keys are set: [`docs/LOGIN.md`](docs/LOGIN.md).

## Run it

You need Node 22.12 or newer.

```sh
npm install
npm run dev        # http://localhost:4801
```

| Command | What it does |
|---|---|
| `npm test` | Runs all tests |
| `npm test -- each/rag.test` | Tests one lesson: it plays to its end, and its Python build works |
| `npm run typecheck` | Checks the types |
| `npm run build` | Checks the types and writes the site to `dist` |
| `npm run preview` | Shows the built site on http://localhost:4802, with the same headers as the real host |

### Publish it

A push to `main` publishes the site. Vercel builds it while GitHub Actions runs the tests in four parts. When the build fails, the old version stays online. When a test fails, it stays online only if the check `Tests` is on under Deployment Checks in the Vercel project. A push to another branch publishes nothing. GitHub Actions builds each pull request with and without the login, and that is part of the check `Tests`. For a preview, add the branch with `true` under `git.deploymentEnabled` in `vercel.json`.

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
| `src/account`, `server`, `api` | The optional login and the sync of progress |
| `public/takehome` | The example help centre and the test questions |
| `scripts` | The measurements, the example data and the images |

It is built with React, TypeScript, Vite, Tailwind CSS and shadcn/ui.

## Where the numbers come from

The lessons show real results, not invented ones. The scripts in `scripts` ran small models on one computer and saved what came out in `src/data`. An example that is made up says so. [`docs/SOURCES.md`](docs/SOURCES.md) says where the facts come from.

You need the scripts only to measure again. The first lines of each script say what it needs, such as [Ollama](https://ollama.com) with `embeddinggemma`.

## Before you change something

- The interface: [`docs/DESIGN.md`](docs/DESIGN.md)
- A lesson: [`docs/TEACHING.md`](docs/TEACHING.md)
- The login: [`docs/LOGIN.md`](docs/LOGIN.md)
- The rules for all code: [`CLAUDE.md`](CLAUDE.md)
