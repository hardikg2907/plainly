/** Plays one lesson, round or page. The content says what each screen must show, so a screen that differs is a fault. */
import type { Browser } from "playwright-core";
import type { Check } from "../../src/content/types.ts";
import type { AskStep, BuildStep, Lesson, Round } from "../../src/content/types.ts";
import type * as Logic from "../../src/lesson/logic.ts";
import type * as Markup from "../../src/lib/markup.ts";
import { framesWithBoth, inspect, isStill } from "./inspect.ts";
import { judge, type ScreenKind, type Size, wrongNumber } from "./rules.ts";

export interface Content {
  lessons: Lesson[];
  cases: Record<string, Check[]>;
  rounds: Record<string, Round>;
  /** The names of the help pages on the map. */
  pages: { id: string; name: string }[];
  logic: typeof Logic;
  /** The letters of the steps in a question about an order. */
  letters: string[];
  plain: typeof Markup.plain;
}

export interface Job {
  /** The name of the folder of the report. */
  name: string;
  path: string;
  size: Size;
  /** Chooses wrong answers first, where the screen allows it. */
  wrong: boolean;
  /** Plays with movement, and checks only that the words wait for the picture. */
  timing: boolean;
  out: string;
  lesson?: Lesson;
  round?: Round;
}

/** One screen of the report. `key` is the same at each size. */
export interface Screen { key: string; step: string; say: string; pic: string; file: string }
export interface Result { job: Job; screens: Screen[]; faults: string[]; notes: string[] }

/** A press within 0.6 s of a new result does not count. The page's clock jumps over it, so that no run waits. */
const skipClock = () => {
  const real = performance.now.bind(performance);
  let skipped = 0;
  performance.now = () => real() + skipped;
  Object.assign(window, { skipAhead: () => { skipped += 600; } });
};

export async function walk(browser: Browser, content: Content, base: string, job: Job): Promise<Result> {
  const { size, lesson, round } = job;
  const screens: Screen[] = [], faults = new Map<string, string>(), notes = new Set<string>();
  const context = await browser.newContext({ viewport: size, colorScheme: size.theme, reducedMotion: job.timing ? "no-preference" : "reduce" });
  // A round opens only after its lesson is finished.
  if (round) {
    await context.addInitScript(([id, day]) => {
      if (!localStorage.getItem("plainly.v1")) localStorage.setItem("plainly.v1", JSON.stringify({ v: 1, started: day, activeDays: [day], lessons: { [id!]: { step: "end", done: day } } }));
    }, [job.name.replace(/^follow-/, ""), new Date().toLocaleDateString("sv")]);
  }
  await context.addInitScript(skipClock);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  let step = "start";
  /** The same fault on many screens of a step is one line, with the first screen. */
  const fault = (what: string, file?: string) => { const key = `${step}: ${what}`; if (!faults.has(key)) faults.set(key, file ? `${key} (${file})` : key); };
  page.on("pageerror", (e) => fault(`page error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") fault(`console error: ${m.text().slice(0, 200)}`); });
  let loading = 0;
  page.on("request", () => loading++);
  page.on("requestfinished", () => loading--);
  page.on("requestfailed", () => loading--);

  const squash = (s: string) => content.plain(s).replace(/\s/g, "");
  /** Waits until an element at `selector` says `text`. */
  const see = (selector: string, text: string, timeout?: number) => page.waitForFunction(
    ([sel, want]) => [...document.querySelectorAll(sel!)].some((e) => e.textContent!.replace(/\s/g, "") === want),
    [selector, squash(text)], { timeout },
  ).catch(() => { throw new Error(`the screen never showed "${content.plain(text).slice(0, 80)}"`); });
  const words = (pattern: RegExp, what: string, timeout?: number) => page.getByText(pattern).first().waitFor({ timeout }).catch(() => { throw new Error(what); });
  const still = async () => {
    for (let i = 0; loading > 0 && i < 200; i++) await page.waitForTimeout(20);
    await page.waitForFunction(isStill);
  };
  const skip = () => page.evaluate(() => (window as unknown as { skipAhead(): void }).skipAhead());
  // The mouse, as on a phone: a click can do things that a key does not.
  const press = async () => {
    await page.locator("#next").click();
    // A button under the pointer looks different on the screen that follows.
    await page.mouse.move(0, 0);
  };
  const result = () => page.locator("[aria-live] [data-result]").first().waitFor().catch(() => { throw new Error("the answer brought no result"); });

  let shots = 0;
  const shot = async (kind: ScreenKind, key: string, say = "", pic = "") => {
    if (job.timing) return;
    await still();
    // The replies of a round are long, so on a phone the reader scrolls through them.
    const found = judge(await page.evaluate(inspect), round && size.width < 600 ? "page" : kind, size.width);
    const file = `${size.name}-${String(++shots).padStart(2, "0")}.png`;
    found.faults.forEach((f) => fault(f, file));
    found.notes.forEach((n) => notes.add(`${step}: ${n}`));
    await page.screenshot({ path: `${job.out}/${file}`, fullPage: kind === "page" });
    screens.push({ key, step, say: content.plain(say), pic, file });
  };
  /** Takes the screen of a result, so that the next press counts. */
  const shotResult = async (kind: ScreenKind, key: string, say = "") => {
    await shot(kind, key, say);
    await skip();
  };
  /** A new question has nothing to complain about yet. */
  const fresh = async () => { for (const text of await page.locator("main [role=alert]").allTextContents()) fault(`an error shows before any answer: "${text}"`); };

  /** Presses on, to a screen where a thought comes. */
  const toThought = async (say: string, pic: string, key: string, from: () => Promise<void>) => {
    const frames = job.timing ? page.evaluate(framesWithBoth) : undefined;
    await from();
    await see("[data-say]:not([data-waits]), .lesson-text .stack > div", say);
    const both = await frames;
    if (both) fault(`words show while the picture moves (${both} frames, thought ${key})`);
    await shot("thought", key, say, pic);
  };

  const answer = async (l: Lesson, index: number, q: AskStep) => {
    const { logic } = content;
    if (q.kind === "choice") {
      const order = logic.optionOrder(l, index);
      const option = job.wrong ? order.find((o) => o !== q.ok)! : q.ok;
      await page.keyboard.press(String(order.indexOf(option) + 1));
    } else if (q.kind === "order") {
      const shown = logic.mixed(q.items), wanted = job.wrong ? [...q.items].reverse() : q.items;
      for (const item of wanted) await page.keyboard.press(content.letters[shown.indexOf(item)]!);
      await press();
    } else if (q.kind === "number") {
      await page.locator("#number-field").fill(String(job.wrong ? wrongNumber(q.value, q.tolerance) : q.value));
      await press();
    } else {
      const to = job.wrong ? content.pages.find((p) => p.id !== q.page)! : content.pages.find((p) => p.id === q.page)!;
      await page.getByRole("combobox").click();
      await page.getByRole("option", { name: to.name, exact: true }).click();
    }
  };

  const build = async (b: BuildStep) => {
    const gaps = page.locator("[data-gap]");
    for (const [i, part] of (b.parts ?? []).entries()) {
      await words(new RegExp(`^Part ${i + 1} of ${b.parts!.length}$`), `part ${i + 1} of the build did not come`);
      await shot("build", `${step}:part${i}`, part.say);
      const check = async (texts: string[], expected: RegExp, what: string) => {
        for (const [g, t] of texts.entries()) await gaps.nth(g).fill(t);
        await press();
        // Python can take long to start.
        await words(expected, what, 90_000);
      };
      if (job.wrong) {
        await check(part.fill.map(() => "nothing"), /^Not quite\.$/, `part ${i + 1}: a wrong answer brought no result`);
        await shot("build", `${step}:part${i}-wrong`, part.say);
      }
      await check(part.fill, /^Yes, that is right\.$/, `part ${i + 1}: the "fill" of the lesson is not accepted`);
      await shotResult("build", `${step}:part${i}-right`, part.say);
      await press();
    }
    if (b.parts) {
      await page.locator("#next", { hasText: "Run it" }).waitFor();
      await shot("build", `${step}:whole`, b.title);
      await skip();
      await press();
      await words(/^What came out$/, "the finished build printed nothing", 90_000);
      await shotResult("build", `${step}:ran`, b.title);
    } else {
      await words(/Python is ready/, "Python did not start", 90_000);
      await shot("build", `${step}:whole`, b.title);
      await page.locator("textarea").first().fill(b.solution);
      await press();
      await words(/All \d+ tests pass/, "the solution of the lesson does not pass the tests", 90_000);
      await shotResult("build", `${step}:ran`, b.title);
    }
    await press();
  };

  const playLesson = async (l: Lesson) => {
    await see("#ask", l.title);
    await shot("start", "start", l.title);
    // The press that leaves a screen is made by the screen that comes, so a thought can watch it from the start.
    let leave = press;
    for (const [index, s] of l.steps.entries()) {
      step = s.id;
      if (s.kind === "show") {
        for (const [beat, b] of s.beats.entries()) {
          await toThought(b.say, b.pic, `${s.id}:${beat}`, leave);
          leave = press;
        }
        continue;
      }
      await leave();
      leave = press;
      if (s.kind === "rest") {
        await see("#next", "Continue: how it works");
        await shot("rest", s.id, s.say);
      } else if (s.kind === "build") {
        await build(s);
        // The build has left its own screen already.
        leave = async () => {};
      } else {
        await see("#ask", s.ask);
        await fresh();
        await shot("question", `${s.id}:ask`, s.ask);
        await answer(l, index, s);
        await result();
        await shotResult("answer", `${s.id}:told`, s.ask);
      }
    }
    await leave();
    const cases = content.cases[l.question]!.slice(0, 3);
    for (const [i, c] of cases.entries()) {
      step = `case ${c.id}`;
      await see("h2", c.ask);
      await shot("question", `case${i}:ask`, c.ask);
      const order = content.logic.mixed(c.options.map((o) => o.text));
      const option = job.wrong ? (c.ok + 1) % c.options.length : c.ok;
      await page.keyboard.press(String(order.indexOf(c.options[option]!.text) + 1));
      await result();
      await shotResult("answer", `case${i}:told`, c.ask);
      await press();
    }
    step = "done";
    await words(/^Lesson finished$/, "the lesson did not reach its end");
    await shot("done", "done");
  };

  const playRound = async (r: Round) => {
    for (const [i, q] of r.entries()) {
      step = `question ${i + 1}`;
      const leave = i === 0 ? async () => {} : press;
      if (q.fact) {
        await toThought(q.fact.say, q.fact.pic, `${i}:fact`, leave);
        await press();
      } else await leave();
      await see("#ask", q.ask);
      await shot("question", `${i}:ask`, q.ask);
      await page.keyboard.press(String((job.wrong ? (q.ok + 1) % q.options.length : q.ok) + 1));
      await result();
      await shotResult("answer", `${i}:told`, q.ask);
    }
    await press();
    step = "end";
    await words(/^Follow-up round finished$/, "the round did not reach its end");
    await shot("done", "end");
  };

  try {
    await page.goto(base + job.path);
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    if (lesson) await playLesson(lesson);
    else if (round) await playRound(round);
    else {
      step = job.path;
      await page.locator("main").first().waitFor();
      await shot("page", "page");
    }
  } catch (e) {
    fault(`stuck: ${(e as Error).message.split("\n")[0]}`);
    await page.screenshot({ path: `${job.out}/${size.name}-stuck.png` }).then(() => screens.push({ key: "stuck", step, say: "Stuck here", pic: "", file: `${size.name}-stuck.png` }), () => {});
  } finally {
    await context.close();
  }
  return { job, screens, faults: [...faults.values()], notes: [...notes] };
}
