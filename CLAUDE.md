# Plainly

A free site that teaches AI engineering to developers with 1 to 4 years of experience and no AI knowledge. It explains how things work and why we do them: one idea at a time, a question to check it, a calculation by hand, and a small part to build. Interview practice is a section of its own. The site is static and works fully without an account, and it makes no AI calls. Progress lives in local storage. An optional login with Google saves it through `/api` too (`docs/LOGIN.md`).

Read `docs/DESIGN.md` before you touch the interface, and `docs/TEACHING.md` before you touch a lesson: it is the only place for the tone, the language, the pictures and the way of teaching. `docs/CHAPTERS.md` says how a chapter is built and checked, and `docs/SYLLABUS.md` is the plan for all chapters. `docs/TERMS.md` lists the technical terms that the lessons must use.

## Rules
- **Plain words, real terms.** Short sentences and everyday words explain a term, and never replace it. No idioms, no hype, no emoji, no all-caps labels.
- **Real terms.** Plain words explain a technical term. They never replace it. After a term is explained, use it everywhere: "chunk", not "piece". `docs/TERMS.md` has the list.
- **Only true claims.** Numbers in lessons come from `src/lib/search.ts`, which reads real search results. Never type a measured number into text. Do not add notes that an example is made up: “say” or “take” starts an example, and “in our test” marks a measurement.
- **Content is data.** Lessons, drills and projects live in `src/content`. Do not put teaching text in components. Do not change content unless your task says so; report mistakes instead.
- **Typed and tested.** `npm run typecheck`, `npm test` and `npm run build` must pass. Tests live next to the code. Test the content, the Python tasks, that each lesson plays to its end, and saved progress. For a new screen, test only its main path and what could lose the reader's work. Check looks and movement in the browser. When a test of a small detail stands in the way of a change, delete it.
- **Checks run without a question.** Before a commit that changes code, content or styles, use the project skill `verify` by yourself. No check, review or commit on a branch needs a yes from the owner. `docs/CHAPTERS.md`, part 2, says when to ask: above all, before anything goes online.
- **Accessible.** Everything works with the keyboard. Colour is never the only sign. Respect reduced motion. Text contrast is at least 4.5 to 1.
- **Safe.** Never use `dangerouslySetInnerHTML`. Clean imported data with `clean()` in `src/lib/store.ts`. External links use `rel="noopener noreferrer"`. The headers in `vercel.json` stay strict, so no scripts, fonts or styles from other sites.
- **`/api`.** Never log a body, a cookie, an email or an id. Only three auth routes are open: sign-in, its callback and sign-out. A new field of `Progress` needs a merge rule, and it reaches the server before the browser writes it. The server imports nothing from `src/content`.
- **Comments** explain why, in one line, only when the reason is not obvious.
- Do not start servers on ports 4747, 4801 or 4802; choose another port. Stop only processes that you started, by their saved PID. Never use `pkill` or `killall`.
- To check a page in a browser, use `~/.cache/puppeteer/chrome-headless-shell/mac_arm-156.0.8078.47/chrome-headless-shell-mac-arm64/chrome-headless-shell`, never Google Chrome.

## React rules (from Vercel's React best practices)
- Import modules directly; no barrel files. Load each lesson view, drill view and Python with `React.lazy` or a dynamic import, and preload on hover or focus.
- Derive values during render. Do not copy props or store values into state with an effect.
- Put interaction logic in event handlers, not in effects.
- Read the store with a selector that returns the smallest value the component needs.
- Never define a component inside another component. Hoist static JSX and default objects.
- Use a ternary when the left side of `&&` can be 0 or an empty string.
- Use `startTransition` or `useDeferredValue` for the search box.
- Add a `useMemo` or `memo` only for work that is really expensive.
