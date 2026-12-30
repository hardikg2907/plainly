/**
 * The whole site as text, for agents and search engines that run no JavaScript.
 * Everything here is pure. It needs Vite to load it (`import.meta.glob`, `?raw` and the `@` alias).
 */
import robots from "../public/robots.txt?raw";
import { PACKS, PACK_URL } from "../src/build/pack.tsx";
import { DRILLS, drillOf, KINDS, NEEDS } from "../src/content/drills.ts";
import { CHAPTERS, isListed, LESSONS, lessonOf } from "../src/content/lessons/index.ts";
import { PLANNED } from "../src/content/planned.ts";
import { PROJECTS, projectOf } from "../src/content/projects.ts";
import { QUESTIONS } from "../src/content/questions.ts";
import type { BuildTest, Drill, Lesson, Link, Panel, Round } from "../src/content/types.ts";
import { WORDS, wordOf } from "../src/content/words.ts";
import { correctText, mixed, optionOrder } from "../src/lesson/logic.ts";
import { NAMES } from "../src/lesson/pipe-layout.ts";
import { LOGIN } from "../src/lib/login.ts";
import { data, placeOf, rank, titleOf } from "../src/lib/search.ts";
import { parse, type Part, plain } from "../src/lib/markup.ts";

// A new round file appears here by itself.
const ROUND_FILES = import.meta.glob<{ round: Round }>(["../src/content/follow/*.ts", "!**/*.test.ts"], { eager: true });
const ROUNDS: Record<string, Round> = Object.fromEntries(Object.entries(ROUND_FILES).map(([file, m]) => [file.split("/").at(-1)!.replace(".ts", ""), m.round]));

// ---- Addresses and page data ----

export const SAME: Record<string, string> = { "/readiness": "/progress", "/drills": "/practice", "/build": "/practice" };

export const PATHS: string[] = [
  "/",
  "/course",
  ...CHAPTERS.map((c) => `/chapter/${c.id}`),
  ...LESSONS.map((l) => `/lesson/${l.id}`),
  ...LESSONS.filter((l) => ROUNDS[l.id]).map((l) => `/follow/${l.id}`),
  "/check",
  "/interview",
  ...QUESTIONS.map((q) => `/interview/${q.id}`),
  "/progress",
  "/practice",
  ...DRILLS.map((d) => `/drills/${d.id}`),
  ...PROJECTS.map((p) => `/build/${p.id}`),
  "/words",
  ...WORDS.map((w) => `/words/${w.id}`),
  ...(LOGIN ? ["/privacy", "/terms", "/signed-in"] : []),
];

export interface Meta { title: string; description: string; robots?: "noindex"; same?: string }

const MAX = 160;
/** A description is cut after a whole word, so that search results do not cut it in the middle of one. */
function short(text: string) {
  const s = plain(text).replace(/\s+/g, " ").trim();
  if (s.length <= MAX) return s;
  return `${s.slice(0, MAX - 1).replace(/\s+\S*$/, "").replace(/[,:;.]$/, "")}…`;
}
const questionFor = (l: Lesson) => QUESTIONS.find((q) => q.id === l.question)!;
// A lesson that is not listed has its pages, but no search engine and no other page names it.
const listed = () => LESSONS.filter(isListed);
const listedDrill = (d: Drill) => listed().some((l) => l.id === d.lesson);
const unlisted = (meta: Meta, hidden: boolean): Meta => (hidden ? { ...meta, robots: "noindex" } : meta);
const written = () => CHAPTERS.filter((c) => c.ready);
const planned = () => CHAPTERS.filter((c) => !c.ready);
const counted = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

function chapterMeta(id: string): Meta {
  const chapter = CHAPTERS.find((c) => c.id === id)!;
  const lessons = LESSONS.filter((l) => l.chapter === id);
  const text = chapter.ready ? `${counted(lessons.length, "lesson")}: ${lessons.map((l) => l.title).join(", ")}.` : `A planned chapter, not written yet. ${PLANNED[id]!.text}`;
  return { title: chapter.title, description: short(`${chapter.line}. ${text}`) };
}

export function metaOf(path: string): Meta {
  if (!PATHS.includes(path) && !(path in SAME)) throw new Error(`No page at ${path}`);
  const main = SAME[path];
  if (main) return { ...metaOf(main), same: main };
  const [, kind = "", id = ""] = path.split("/");
  switch (kind) {
    case "": return { title: "Plainly", description: "Learn how AI apps work, and how to build them. Free lessons in plain words, for developers who are new to AI." };
    // A new reader sees the first chapter at "/course", so it is a copy of that chapter's own page.
    case "course": return { ...chapterMeta(LESSONS[0]!.chapter), same: `/chapter/${LESSONS[0]!.chapter}` };
    case "chapter": return chapterMeta(id);
    case "lesson": {
      const l = lessonOf(id)!;
      return unlisted({ title: l.title, description: short(`${l.line}. ${l.see}`) }, !isListed(l));
    }
    case "follow": {
      const l = lessonOf(id)!;
      return { title: `Follow-up: ${l.title}`, description: short(`Three harder interview questions after the lesson “${l.title}”. ${ROUNDS[id]![0].ask}`), robots: "noindex" };
    }
    case "check": return { title: "Check", description: "The interview questions of your finished lessons come back here, each with new cases to answer.", robots: "noindex" };
    case "interview": {
      if (!id) return { title: "Interview", description: short(`${counted(listed().length, "interview question")} with strong answers, follow-up rounds, and drills for talking, choosing and design.`) };
      const l = LESSONS.find((x) => x.question === id)!;
      return unlisted({ title: `Interview: ${l.title}`, description: short(questionFor(l).text) }, !isListed(l));
    }
    case "progress": return { title: "Progress", description: "Your finished lessons, the interview questions that you remember, and the days when you studied.", robots: "noindex" };
    case "practice": return { title: "Practice", description: short(`${counted(DRILLS.filter(listedDrill).length, "short drill")} and ${counted(PROJECTS.filter(isListed).length, "project")} to build yourself, for the ideas in the lessons.`) };
    case "drills": {
      const d = drillOf(id)!;
      return unlisted({ title: d.title, description: short(`${KINDS[d.kind].name}. ${d.intro.join(" ")}`) }, !listedDrill(d));
    }
    case "build": {
      const p = projectOf(id)!;
      return unlisted({ title: p.title, description: short(`A ${p.size.toLowerCase()} project. ${p.line}`) }, !isListed(p));
    }
    case "words": {
      if (!id) return { title: "Words", description: short(`${counted(WORDS.length, "word")} that the lessons use, each explained in plain words.`) };
      const w = wordOf(id)!;
      return { title: "Words", description: short(`${w.name}: ${w.text}`), same: "/words" };
    }
    case "privacy": return { title: "Privacy", description: "What Plainly saves when you sign in, where it is kept, how long, and how to export or delete it." };
    case "terms": return { title: "Terms", description: "The few rules for using Plainly and its optional sign-in." };
    case "signed-in": return { title: "Signing in", description: "The page that you see after you sign in with Google.", robots: "noindex" };
    default: throw new Error(`No data for ${path}`);
  }
}

// ---- Markdown pieces ----

/** Content is plain text with three marks, so signs that Markdown would read as marks are escaped. */
const escape = (s: string) => s.replace(/[\\`*<[\]|]|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, "\\$&");
const inline = (parts: Part[]): string =>
  parts.map((p) => (p.t === "bold" ? `**${inline(p.parts)}**` : p.t === "code" ? `\`${p.v}\`` : escape(p.v))).join("");
/** One line of content. A first sign that would start a list, a quote or a heading is escaped. */
const md = (s: string) => inline(parse(s)).replace(/\s*\n\s*/g, " ").replace(/^([#>+-])(?=\s)/, "\\$1").replace(/^(\d+)([.)])(?=\s)/, "$1\\$2");

const bullets = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
const numbered = (items: string[]) => items.map((i, n) => `${n + 1}. ${i}`).join("\n");
const quote = (text: string) => text.split("\n").map((l) => (l ? `> ${md(l)}` : ">")).join("\n");
const fence = (text: string, language = "") => {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${language}\n${text.replace(/\n$/, "")}\n${ticks}`;
};
const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => "---"), ...rows.map((r) => r.map((c) => md(String(c))))].map((r) => `| ${r.join(" | ")} |`).join("\n");

const tests = (list: BuildTest[]) => table(["What it checks", "Call", "Result"], list.map((t) => [t.why, `\`${t.call}\``, `${t.near === undefined ? "" : "about "}\`${t.want}\``]));

const address = (site: string, path: string) => site.replace(/\/$/, "") + path;
const link = (site: string, title: string, path: string) => `[${escape(title)}](${address(site, path)})`;
const outer = (title: string, url: string) => `[${escape(title)}](${/[()\s]/.test(url) ? `<${url}>` : url})`;
const join = (blocks: (string | false | undefined)[]) => `${blocks.filter(Boolean).join("\n\n")}\n`;
const links = (list: Link[]) => bullets(list.map((l) => [`${outer(l.title, l.url)}. ${l.type}, ${l.level ? `${l.level.toLowerCase()}, ` : ""}${l.length}, from ${md(l.from)}. ${md(l.why)}`, l.part && `The part to ${l.type === "Video" ? "watch" : "read"}: ${md(l.part)}.`, l.ask && `A question that it answers: ${md(l.ask)}`].filter(Boolean).join(" ")));

// The made-up example of the points panel, whose rows live in its component.
const POINTS = [["Page A", "1st", "missing", `${(1 / 61).toFixed(5)} + 0`, 1 / 61], ["Page B", "2nd", "2nd", `${(1 / 62).toFixed(5)} + ${(1 / 62).toFixed(5)}`, 2 / 62]] as const;
const METHODS = { meaning: ["Vector search", 2], keyword: ["Keyword search", 1], sum: ["Scores added", 2], position: ["Fused by rank", 4], router: ["Keyword only for codes", 2] } as const;

/** The text and data of a panel. A scene is only a drawing, and the picture description of its beat tells it. */
function panelMarkdown(panel: Panel, answered = false): string {
  switch (panel.p) {
    case "scene": return "";
    case "walk": return numbered(panel.stops.map((s) => `**${NAMES[s.at]}:** ${md(s.text)}`));
    case "stop": return panel.title ? `${md(panel.title)}: ${panel.lines.map(md).join("; ")}` : "";
    case "try":
    case "map": {
      if (panel.q === undefined) return "";
      const { question, page } = data.questions[panel.q]!;
      return join([
        `On the map, these help pages are closest to “${md(question)}”:`,
        numbered(rank("meaning", panel.q, "page").slice(0, 3).map((h) => `${md(titleOf[h.page]!)}${h.page === page ? " (the right page)" : ""}`)),
      ]).trim();
    }
    case "code": {
      const marked = (panel.mark ?? []).map((i) => i + 1);
      return join([panel.parts && `In its order: ${md([...panel.parts.fixed, panel.parts.last].join(", "))}.`, fence(panel.text), marked.length > 0 && `Marked lines: ${marked.join(", ")}.`, panel.note && md(panel.note)]).trim();
    }
    case "piece": return join([`**${md(panel.label)}**`, quote(panel.text), panel.note && md(panel.note)]).trim();
    case "results": {
      const { question, page } = data.questions[panel.q]!;
      return join([
        `Question: “${md(question)}” Right page: ${md(titleOf[page]!)}.`,
        ...panel.methods.map((method) => {
          const hits = rank(method, panel.q), place = hits.findIndex((h) => h.page === page) + 1;
          const [name, digits] = METHODS[method];
          return join([
            `${panel.simple ? "Word search" : name}:`,
            numbered(hits.slice(0, panel.k ?? 3).map((h) => `${md(titleOf[h.page]!)}${panel.simple ? "" : `, score ${h.score.toFixed(digits)}`}`)),
            (place === 0 || place > (panel.k ?? 3)) && `Right page: ${place ? `rank ${place}` : "not found"}.`,
          ]).trim();
        }),
      ]).trim();
    }
    case "points": return answered ? `Totals: ${POINTS.map(([name, , , sum, total]) => `${name}: ${sum} = ${total.toFixed(5)}`).join(". ")}.` : join([
      "Two pages, two lists.",
      table(["Page", "Vector list", "Keyword list"], POINTS.map(([name, a, b]) => [name, a, b])),
    ]).trim();
    case "places": return join([
      `${METHODS[panel.method][0]}: the rank of the right page.`,
      table(["Question", "Right page", "Rank"], panel.qs.map((q) => [data.questions[q]!.question, titleOf[data.questions[q]!.page]!, placeOf(panel.method, q) || "missing"])),
    ]).trim();
    case "table": return join([panel.title && `**${md(panel.title)}**`, table(panel.head.map(md), panel.rows)]).trim();
    default: return panel satisfies never;
  }
}

// ---- Lessons ----

/** `base` is the heading level of the title, so that all lessons fit under one title in one file. */
function lessonBlocks(lesson: Lesson, site: string, base: number) {
  const h = (level: number, text: string) => `${"#".repeat(base + level - 1)} ${text}`;
  const question = questionFor(lesson);
  const chapter = CHAPTERS.find((c) => c.id === lesson.chapter)!;
  const round = ROUNDS[lesson.id];
  const out: (string | false | undefined)[] = [];
  // A panel that stays on screen over several steps is written once.
  const shown = new Set<string>();
  const panel = (p: Panel | undefined, answered = false) => {
    if (!p) return;
    const text = panelMarkdown(p, answered);
    if (text && !shown.has(text)) out.push(text);
    shown.add(text);
  };

  out.push(
    h(1, md(lesson.title)),
    `**${md(lesson.line)}.**`,
    `Chapter: ${md(chapter.title)}. About ${lesson.minutes} minutes. ${link(site, "Open the interactive lesson", `/lesson/${lesson.id}`)}.`,
    h(2, "The interview question"),
    quote(question.text),
    md(lesson.see),
    h(2, "The lesson"),
  );

  let asked = 0;
  lesson.steps.forEach((step, i) => {
    switch (step.kind) {
      case "show":
        out.push(h(3, md(step.title)));
        for (const beat of step.beats) {
          out.push(...beat.say.split("\n").map(md), `> Picture: ${md(beat.pic)}`);
          panel(beat.panel ?? step.panel);
        }
        out.push(`**Main point:** ${md(step.keep)}`);
        return;
      case "choice":
      case "order":
      case "number":
      case "pick-page": {
        out.push(h(3, `Question ${++asked}`), ...(step.teach ?? []).map(md));
        panel(step.panel);
        out.push(`**${md(step.ask)}**`, step.kind === "choice" && step.guess && "Make a guess. There is no wrong answer here.");
        const order = optionOrder(lesson, i);
        const pages = data.pages.filter((p) => data.map.pages[p.id]).map((p) => md(p.title));
        if (step.kind === "choice") out.push(numbered(order.map((o) => md(step.options[o]!))));
        else if (step.kind === "order") out.push("Put these in order:", bullets(mixed(step.items).map(md)));
        else if (step.kind === "number") out.push(`Answer with a number${step.unit ? ` (${md(step.unit)})` : ""}.`);
        else out.push("Choose one page:", bullets(pages));
        out.push(`**Hint:** ${md(step.hint)}`, h(4, "Answer"));
        if (step.kind === "choice" && step.guess) {
          const reasons = order.flatMap((o, n) => (step.miss[o] ? [`Option ${n + 1}: ${md(step.miss[o])}`] : []));
          out.push(`The result: ${order.indexOf(step.ok) + 1}. ${md(step.options[step.ok]!)}`, reasons.length > 0 && "If you guessed another option:", bullets(reasons));
        } else if (step.kind === "choice") {
          out.push(`Right answer: ${order.indexOf(step.ok) + 1}. ${md(step.options[step.ok]!)}`, "Why the other options are wrong:",
            bullets(order.flatMap((o, n) => (o === step.ok ? [] : [`Option ${n + 1}: ${md(step.miss[o]!)}`]))));
        } else if (step.kind === "order") out.push("The right order:", numbered(step.items.map(md)));
        else out.push(`Right answer: ${md(correctText(step))}`);
        out.push(...step.then.map(md));
        // The picture changes after an answer, and some panels then show more.
        panel(step.panelAfter ?? step.panel, true);
        return;
      }
      case "rest":
        out.push(h(3, md(step.title)), ...step.say.split("\n").map(md), "This is a good place to stop. The rest of the lesson shows how it works.");
        return;
      case "build":
        out.push(
          h(3, md(step.title)), ...(step.parts ? [] : step.task.map(md)),
          step.given && "This code is there already, and it runs first:", step.given && fence(step.given, "python"),
          step.data && `Data that the code can use: ${step.data.map((d) => `\`${d}\` from ${link(site, `${d}.json`, `/data/${d}.json`)}`).join(", ")}.`,
        );
        if (step.parts) {
          out.push(`This Python task has ${step.parts.length} small parts. In each part, fill every \`___\`. The code of the earlier parts runs first. Any answer that passes the tests is right.`);
          step.parts.forEach((p, n) => out.push(
            h(4, `Part ${n + 1} of ${step.parts!.length}: ${md(p.title)}`), md(p.say), fence(p.code, "python"),
            p.python && "What the Python means:", p.python && bullets(p.python.map((x) => `\`${x.code}\` ${md(x.means)}`)),
            "The tests:", tests(p.tests), `**Hint:** ${md(p.hint)}`, `**What fits:** ${p.fill.map((f) => `\`${f}\``).join(", then ")}`,
          ));
          out.push(h(4, "The whole task without help"), ...step.task.map(md));
        }
        out.push(
          "Start with this code:", fence(step.starter, "python"), "The tests:", tests(step.tests),
          "**Hints:**", numbered(step.hints.map(md)), h(4, "A solution"), fence(step.solution, "python"),
          step.play && (step.play.includes("\n") ? "Run these lines with it:" : "Run this line with it:"), step.play && fence(step.play, "python"), ...step.then.map(md),
          ...(step.own ? [h(4, "Run it on your own computer"), md(step.own.say), ...step.own.steps.flatMap((s, n) => [
            `${n + 1}. ${md(s.say)}${s.links ? ` ${s.links.map((l) => (l.url.startsWith("/") ? link(site, l.title, l.url) : outer(l.title, l.url))).join(", ")}` : ""}`,
            s.code && fence(s.code.text, s.code.python ? "python" : "sh"),
          ]), md(step.own.then)] : []),
          `**Main point:** ${md(step.keep)}`,
        );
        return;
      default: return step satisfies never;
    }
  });

  out.push(h(2, "A strong answer"), bullets(question.parts.map((p) => `**${md(p.name)}.** ${md(p.text)}`)));
  if (question.more.length) out.push(h(2, "More interview questions"), ...question.more.flatMap((m) => [h(3, md(m.q)), md(m.a)]));

  if (round) {
    out.push(h(2, "Follow-up round"), "The interviewer goes on from your answer.");
    round.forEach((f, i) => {
      out.push(h(3, `Follow-up ${i + 1}`), `**${md(f.ask)}**`);
      if (f.fact) {
        out.push(...f.fact.say.split("\n").map(md), `> Picture: ${md(f.fact.pic)}`);
        panel(f.fact.panel);
      }
      out.push(
        numbered(f.options.map((o) => md(o.text))),
        h(4, "Answer"),
        `Best reply: ${f.ok + 1}. ${md(f.options[f.ok]!.text)}`,
        "The reasons:",
        bullets(f.options.map((o, n) => `Reply ${n + 1}: ${md(o.why)}`)),
        `**A strong reply in full:** ${md(f.strong)}`,
      );
    });
  }

  const used = new Set([...JSON.stringify([lesson, question, round]).matchAll(/\[\[([a-z0-9-]+)/g)].map((m) => m[1]!));
  const words = [...used].flatMap((id) => wordOf(id) ?? []);
  out.push(words.length > 0 && h(2, "Words in this lesson"), bullets(words.map((w) => `**${md(w.name)}:** ${md(w.text)}`)));
  if (lesson.links.length) out.push(h(2, "Go further"), links(lesson.links));
  out.push(h(2, "Sources"), bullets(lesson.sources.map((s) => `${outer(s.title, s.url)}. ${md(s.from)}, ${s.year}. ${md(s.backs)}`)));

  const all = listed(), at = all.indexOf(lesson), before = all[at - 1], after = at < 0 ? undefined : all[at + 1];
  // Two paragraphs, because a list here would join the list of sources.
  if (before) out.push(`Previous lesson: ${link(site, before.title, `/lesson/${before.id}.md`)}`);
  if (after) out.push(`Next lesson: ${link(site, after.title, `/lesson/${after.id}.md`)}`);
  return out;
}

export function lessonMarkdown(id: string, site: string): string {
  const lesson = lessonOf(id);
  if (!lesson) throw new Error(`No lesson ${id}`);
  return join(lessonBlocks(lesson, site, 1));
}

export function llmsFull(site: string): string {
  return join([
    "# Plainly: all lessons",
    `${counted(listed().length, "lesson")}, in order. Each question has its answer under it. ${link(site, "About this site", "/llms.txt")}.`,
    ...listed().flatMap((l) => lessonBlocks(l, site, 2)),
  ]);
}

// ---- Words, drills, projects ----

export function wordsMarkdown(site: string): string {
  const sorted = [...WORDS].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  return join([
    "# Words",
    `Every term that the lessons use, in plain words. ${link(site, "Open the interactive page", "/words")}.`,
    ...sorted.flatMap((w) => {
      const first = listed().find((l) => JSON.stringify(l.steps).includes(`[[${w.id}|`) || JSON.stringify(l.steps).includes(`[[${w.id}]]`));
      return [`## ${md(w.name)}`, md(w.text), first && `First used in: ${link(site, first.title, `/lesson/${first.id}.md`)}`];
    }),
  ]);
}

function drillBlocks(drill: Drill): { question: (string | false)[]; solution: (string | false)[] } {
  switch (drill.kind) {
    case "bug":
    case "log": return {
      question: [md(drill.ask), fence(drill.lines.map((l, i) => `${String(i + 1).padStart(2)}  ${l}`.trimEnd()).join("\n")), `**Hint:** ${md(drill.hint)}`],
      solution: [
        `${drill.bad.length > 1 ? "Right lines" : "Right line"}: ${drill.bad.map((i) => i + 1).join(", ")}.`,
        ...drill.then.map(md),
        "Why some other lines are not the answer:",
        bullets(Object.entries(drill.notes).map(([i, note]) => `Line ${Number(i) + 1}: ${md(note)}`)),
      ],
    };
    case "numbers": return {
      question: drill.parts.flatMap((p, i) => [`### Part ${i + 1}`, md(p.ask), `Answer in: ${md(p.unit)}.`, `**Hint:** ${md(p.hint)}`]),
      solution: drill.parts.flatMap((p, i) => [`### Answer ${i + 1}`, `${p.value} ${md(p.unit)}`, md(p.work), md(p.then)]),
    };
    case "choose": return drill.jobs ? {
      question: [md(drill.ask), "The same ways for each job:", numbered(drill.ways.map(md)), ...drill.jobs.flatMap((j) => [`### ${md(j.title)}`, ...j.facts.map(md)])],
      solution: [
        ...drill.jobs.flatMap((j) => [`### ${md(j.title)}`, `**Right:** ${md(drill.ways[j.ok]!)}.`, bullets(drill.ways.map((w, i) => `**${md(w)}.** ${md(j.why[i]!)}`))]),
        "### All jobs", table(["Job", "Way", "In one sentence"], drill.jobs.map((j) => [j.title, drill.ways[j.ok]!, j.gist])),
        ...drill.closing.map(md),
      ],
    } : {
      question: [md(drill.ask), ...drill.options.flatMap((o) => [`### ${md(o.name)}`, md(o.text)])],
      solution: [...drill.options.flatMap((o) => [`### ${md(o.name)}`, bullets(o.points.map(md))]), ...drill.closing.map(md)],
    };
    case "talk": return {
      question: [md(drill.ask), `Time: ${drill.seconds} seconds.`],
      solution: ["A good answer has these points:", bullets(drill.points.map(md))],
    };
    case "design": return {
      question: [md(drill.ask), `Time: ${drill.seconds / 60} minutes. Answer these in order:`, numbered(drill.parts.map((p) => `**${md(p.name)}.** ${md(p.ask)}`))],
      solution: drill.parts.flatMap((p) => [`### ${md(p.name)}`, bullets(p.points.map(md))]),
    };
    default: return drill satisfies never;
  }
}

export function drillMarkdown(id: string, site: string): string {
  const drill = drillOf(id);
  if (!drill) throw new Error(`No drill ${id}`);
  const lesson = lessonOf(drill.lesson)!, { question, solution } = drillBlocks(drill);
  return join([
    `# ${md(drill.title)}`,
    `${KINDS[drill.kind].name}. About ${drill.minutes} minutes. ${link(site, "Open the interactive drill", `/drills/${drill.id}`)}. It builds on the lesson ${link(site, lesson.title, `/lesson/${lesson.id}.md`)}.`,
    ...drill.intro.map(md),
    NEEDS[id] && `**The idea that you need:** ${md(NEEDS[id])}`,
    "## The question",
    ...question,
    "## The solution",
    ...solution,
  ]);
}

export function projectMarkdown(id: string, site: string): string {
  const p = projectOf(id);
  if (!p) throw new Error(`No project ${id}`);
  const pack = PACKS[id];
  return join([
    `# ${md(p.title)}`,
    `${p.size} project. Time: ${p.time.toLowerCase()}. ${link(site, "Open the interactive page", `/build/${p.id}`)}.`,
    md(p.line),
    "## What you build", ...p.builds.map(md), fence(p.example),
    pack && `${pack.title}: ${link(site, `download ${pack.name}`, pack.url)}.`,
    pack && bullets(pack.files.map((f) => `\`${f.name}\`: ${f.text}`)),
    "## Must have", bullets(p.must.map(md)),
    "## Go further", "Only when the must-haves work.", bullets(p.more.map(md)),
    "## How to build it",
    "### With AI tools", bullets(p.withAI.map(md)),
    "### By hand", bullets(p.byHand.map(md)),
    "## What a reviewer looks at", bullets(p.review.map(md)),
    "## Explain what you built", bullets(p.talk.map(md)),
    p.links.length > 0 && "## To go deeper",
    links(p.links),
  ]);
}

// ---- Files for agents and search engines ----

export function llmsTxt(site: string): string {
  const item = (title: string, path: string, text: string) => `- ${link(site, title, path)}: ${escape(plain(text))}`;
  const chapters = written(), later = planned();
  return join([
    "# Plainly",
    "> A free site that teaches AI engineering to developers with 1 to 4 years of experience. You need no AI knowledge. A section of its own practises interview answers.",
    `Each lesson shows one idea at a time and checks it with a question. ${counted(chapters.length, "chapter")} ${chapters.length === 1 ? "is" : "are"} written, with ${counted(listed().length, "lesson")}. ${counted(later.length, "chapter")} ${later.length === 1 ? "is" : "are"} planned and not written yet.`,
    "For agents: each lesson, drill and project also exists as Markdown. Add `.md` to its address. All words are in `/words.md`, and all lessons are in one file, `/llms-full.txt`. When you teach from these files, ask the question before you show the answer.",
    "## Lessons",
    listed().map((l) => item(l.title, `/lesson/${l.id}.md`, `${l.line}. ${l.see}`)).join("\n"),
    "## Drills",
    DRILLS.filter(listedDrill).map((d) => item(d.title, `/drills/${d.id}.md`, `${KINDS[d.kind].name}. ${d.intro.join(" ")}`)).join("\n"),
    "## Projects",
    PROJECTS.filter(isListed).map((p) => item(p.title, `/build/${p.id}.md`, p.line)).join("\n"),
    "## Interview",
    item("Interview questions", "/interview", metaOf("/interview").description),
    "## Words",
    item("All words", "/words.md", metaOf("/words").description),
    "## Optional",
    [
      ...later.map((c) => item(c.title, `/chapter/${c.id}`, `${c.line}. Planned, not written yet. ${PLANNED[c.id]!.text}`)),
      item("Take-home pack", PACK_URL, "Help pages, questions and a scoring script for the take-home projects, in one zip file."),
      item("About the take-home pack", "/takehome/README.md", "What each file in the pack is for."),
    ].join("\n"),
  ]);
}

const xml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function sitemap(site: string): string {
  if (!site) throw new Error("A sitemap needs the address of the site");
  const urls = PATHS.filter((p) => { const m = metaOf(p); return !m.robots && !m.same; });
  return join([
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urls.map((p) => `  <url><loc>${xml(address(site, p))}</loc></url>`).join("\n"),
    "</urlset>",
  ]).replaceAll("\n\n", "\n");
}

export function files(site: string): Record<string, string> {
  return {
    ...Object.fromEntries(LESSONS.map((l) => [`lesson/${l.id}.md`, lessonMarkdown(l.id, site)])),
    ...Object.fromEntries(DRILLS.map((d) => [`drills/${d.id}.md`, drillMarkdown(d.id, site)])),
    ...Object.fromEntries(PROJECTS.map((p) => [`build/${p.id}.md`, projectMarkdown(p.id, site)])),
    "words.md": wordsMarkdown(site),
    "llms.txt": llmsTxt(site),
    "llms-full.txt": llmsFull(site),
    "robots.txt": site ? `${robots.trimEnd()}\n\nSitemap: ${address(site, "/sitemap.xml")}\n` : robots,
    ...(site ? { "sitemap.xml": sitemap(site) } : {}),
  };
}
