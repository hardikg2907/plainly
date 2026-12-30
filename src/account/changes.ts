import { lessonLine } from "@/content/outline";
import { indexOf } from "@/lesson/place";
import { dayKey } from "@/lib/dates";
import { clean as cleanCore, empty as nothing, type Progress as Core } from "@/lib/store";
import { gapParts } from "./gap-parts";
import { mergeProgress } from "./merge-progress";
import { clean, empty, type Mark, type Progress, type SavedRound, type Work } from "./progress-data";

/* The site saves its progress without times. This compares two states of it, and says what changed in the form of the record. */

/** What the site saved: its progress, and the texts that have keys of their own. */
export type Here = Core & { work: Record<string, Work> };

/** The record as the site saves it. */
export const toCore = (p: Progress): Core => cleanCore(p)!;
/** A new record. Nobody knows when its entries changed. */
export const toRecord = ({ work, ...core }: Here): Progress =>
  mergeProgress(clean({ ...core, work, lessons: Object.fromEntries(Object.entries(core.lessons).map(([id, l]) => [id, placed(id, l)])) })!, empty());

const js = JSON.stringify;
const contentOf = (m: Mark) => js([m.day, m.got, m.of, m.kind, m.text, Boolean(m.cases)]);
/** Everything in it that can change alone, as text. */
export function entriesOf(p: Here) {
  const all = new Map<string, string>(), add = (key: string, v: string | number) => { all.set(key, `${v}`); };
  const each = <T,>(from: Record<string, T>, f: (id: string, x: T) => void) => { for (const id in from) f(id, from[id]!); };
  // A plan that ended before the first study day changes nothing.
  add("plan", js([p.planDays, p.plans.filter((x) => p.started && x.until > p.started)]));
  for (const day of p.activeDays) add(`day.${day}`, 1);
  each(p.lessons, (id, l) => { add(`lesson.${id}`, js([l.step, l.beat ?? 0])); if (l.done) add(`done.${id}`, l.done); });
  each(p.marks, (q, list) => { for (const m of list) { const key = `mark.${q}|${contentOf(m)}`; add(key, Number(all.get(key) ?? 0) + 1); } });
  each(p.due, (q, d) => add(`due.${q}`, js([d.day, d.gap])));
  each(p.drills, (id, day) => add(`drill.${id}.${day}`, 1));
  each(p.drillDays, (id, days) => { for (const day of days) add(`drill.${id}.${day}`, 1); });
  each(p.projects, (id, points) => { for (const i of points) add(`project.${id}.${i}`, 1); });
  each(p.links, (id, link) => add(`link.${id}`, link));
  each(p.drafts, (key, d) => add(`draft.${key}`, js([d.day, d.stage, d.text, d.set, d.picks, d.at, d.said ?? []])));
  each(p.rounds, (id, r) => { add(`round.${id}`, js([r.step, r.picks])); for (const d of r.days) add(`result.${id}.${d.day}`, d.got); });
  each(p.builds, (lesson, steps) => each(steps, (step, how) => add(`build.${lesson}.${step}`, how)));
  each(p.gaps, (lesson, steps) => each(steps, (step, g) => each(gapParts(`gaps.${lesson}.${step}`, g), (key, v) => add(key, js(v)))));
  each(p.work, (id, w) => add(`work.${id}`, js([w.text, w.on ?? ""])));
  return all;
}

export function isEqual(a: Here, b: Here) {
  const x = entriesOf(a), y = entriesOf(b);
  return a.started === b.started && x.size === y.size && [...x].every(([k, v]) => y.get(k) === v);
}

/** The place of a step makes it comparable with another device. In a finished lesson a reader can go back on purpose, so only the time counts there. */
function placed(id: string, l: Core["lessons"][string], before?: Progress["lessons"][string], known = 0): Progress["lessons"][string] {
  const line = lessonLine(id), n = line ? indexOf(line, l.step) : 0;
  if (l.done || !n || (before && !before.n && known)) return l;
  // A changed lesson can have this step at an earlier place, and it must still count as further.
  return { ...l, n: Math.min(99, Math.max(n, (before?.n ?? 0) + (before?.step === l.step ? 0 : 1))) };
}

export interface Rules {
  /** The first time to give. */
  at: number;
  /** Is this an old value, which a tab wrote back? Then it is no change. */
  old?: (key: string, value: string) => boolean;
  /** The reader did this in one tab, so an entry that was saved again with the same content counts as done again. */
  own?: boolean;
}
/** What changed from one state to the other, with new times. Null when there is nothing. What can only grow is never missing on purpose. */
export function changesOf(record: Progress, from: Here, to: Here, { at, old = () => false, own = false }: Rules): Progress | null {
  const a = entriesOf(from), b = entriesOf(to), out = empty(), { times } = out, today = dayKey();
  let next = at, any = false, studied = false;

  const lesson = (id: string) => {
    const l = to.lessons[id]!, done = l.done ?? record.lessons[id]?.done ?? null;
    out.lessons[id] = placed(id, { ...l, done }, record.lessons[id], record.times[`lesson.${id}`]);
    for (const [key, t] of Object.entries(record.times)) if (key.startsWith(`done.${id}.`)) times[key] ??= t;
    times[`lesson.${id}`] = at;
  };
  const finished = (id: string, day: string) => { lesson(id); times[`done.${id}.${day}`] = at; studied = true; };
  const round = (id: string): SavedRound => out.rounds[id] ??= { ...(record.rounds[id] ?? { step: 0, picks: [] }), days: [...(record.rounds[id]?.days ?? [])] };
  const placeOf = (id: string) => { const { step, picks } = to.rounds[id]!; Object.assign(round(id), { step, picks }); times[`round.${id}`] = at; };
  const result = (id: string, day: string) => {
    const r = round(id), { got } = to.rounds[id]!.days.find((d) => d.day === day)!;
    r.days = [...r.days.filter((d) => d.day !== day), { day, got, at }];
    if (!(`round.${id}` in times) && record.times[`round.${id}`]) times[`round.${id}`] = record.times[`round.${id}`]!;
    studied = true;
  };
  const drill = (id: string, day: string) => {
    (out.drillDays[id] ??= []).push(day);
    if (!(out.drills[id]! > day)) out.drills[id] = day;
    times[`drill.${id}.${day}`] = at;
    studied = true;
  };

  let changed = 0;
  for (const key of new Set([...b.keys(), ...a.keys()])) {
    const value = b.get(key) ?? "";
    if (value === (a.get(key) ?? "")) continue;
    changed++;
    const bar = key.indexOf("|"), [kind, id = "", part = ""] = key.slice(0, bar < 0 ? undefined : bar).split(".");
    if (kind === "due" || old(key, value)) continue;
    // These only grow.
    if (!value && !/^(project|link|draft|gaps|work)$/.test(kind!)) continue;
    if (kind === "mark") {
      const more = Number(value) - Number(a.get(key) ?? 0), mark = to.marks[id]!.find((m) => contentOf(m) === key.slice(bar + 1))!;
      if (more <= 0) continue;
      const list = out.marks[id] ??= [...(record.marks[id] ?? [])];
      for (let i = 0; i < more; i++) list.push({ ...mark, at: next++ });
      if (to.due[id]) out.due[id] = to.due[id];
      // Finishing a lesson again looks like the first time, but for the answer.
      if (mark.kind === "lesson") for (const l in to.lessons) if (to.lessons[l]!.done && lessonLine(l)?.question === id) finished(l, mark.day);
      studied = true;
    } else if (kind === "done") {
      if (a.has(key) && a.get(key)! < value) continue;
      finished(id, value);
    } else if (kind === "lesson") lesson(id);
    else if (kind === "day") { out.activeDays.push(id); times[key] = at; }
    else if (kind === "drill") drill(id, part);
    else if (kind === "round") placeOf(id);
    else if (kind === "result") result(id, part);
    else if (kind === "plan") {
      // The record knows the first plan. The site can name another one for the days before the first study day.
      Object.assign(out, { planDays: to.planDays, plans: to.plans.map((x, i) => (i ? x : { ...x, days: record.plans[0]?.days ?? record.planDays })) });
      for (const [k, t] of Object.entries(record.times)) if (/^plan(\.|$)/.test(k)) times[k] ??= t;
      const last = to.plans.at(-1);
      times[last ? `plan.${last.until}` : "plan"] = at;
    } else {
      times[key] = at;
      if (kind === "project") studied = true;
      if (kind === "build") (out.builds[id] ??= {})[part] = to.builds[id]![part]!;
      // The parts that did not change have no time here, so they win nowhere.
      else if (kind === "gaps") { const g = to.gaps[id]?.[part]; if (g) (out.gaps[id] ??= {})[part] = g; }
      else if (value) {
        if (kind === "project") (out.projects[id] ??= []).push(Number(part));
        else if (kind === "link") out.links[id] = value;
        else if (kind === "draft") out.drafts[id] = to.drafts[id]!;
        else out.work[key.slice(5)] = to.work[key.slice(5)]!;
      }
    }
    any = true;
  }
  if (own) {
    // The site makes a new object for each round that it saves, and keeps the others.
    for (const id in to.rounds) if (to.rounds[id] !== from.rounds[id]) { placeOf(id); if (from.rounds[id]?.days !== to.rounds[id]!.days && to.rounds[id]!.days.some((d) => d.day === today)) result(id, today); any = true; }
    // Nothing says which drill was finished again, so it counts for all of today.
    if (to.drills !== from.drills && ![...b].some(([key, v]) => key.startsWith("drill.") && a.get(key) !== v)) { for (const id in to.drills) if (to.drills[id] === today) { drill(id, today); any = true; } }
    // Practice saves the day and nothing else.
    if ((studied || !changed) && to.activeDays.includes(today)) { if (!out.activeDays.includes(today)) out.activeDays.push(today); times[`day.${today}`] = at; any = true; }
  }
  if (!any) return null;
  out.started = to.started;
  return clean(out);
}

/** All of this progress with new times after `at`, for what stays after "Start over" and for an import. */
function renewed(p: Progress, at: number): Progress {
  const { started } = p, each = <T,>(all: Record<string, T>, change: (x: T, key: string) => T) => Object.fromEntries(Object.entries(all).map(([k, v]) => [k, change(v, k)]));
  // The first plan gets the first study day as its start. With only a time, it would begin today.
  const plans = started && !(p.plans[0] && p.plans[0].until <= started) ? [{ until: started, days: empty().planDays }, ...p.plans] : p.plans;
  const keys: string[] = [...(plans.length || js(p.planDays) === js(empty().planDays) ? [] : ["plan"]), ...plans.map((x) => `plan.${x.until}`), ...p.activeDays.map((d) => `day.${d}`)];
  // No two answers get the same moment, because it tells equal answers apart.
  let to = at;
  const marks = each(p.marks, (list) => list.map((m) => ({ ...m, at: ++to })));
  const kept = each(p.kept, (list, key) => [...list].reverse().map((k) => { keys.push(`kept.${key}.${++to}`); return { ...k, at: to }; }).reverse());
  to++;
  const rounds = each(p.rounds, (r) => ({ ...r, days: r.days.map((d) => ({ ...d, at: to })) }));
  for (const [id, l] of Object.entries(p.lessons)) keys.push(`lesson.${id}`, ...(l.done ? [`done.${id}.${l.done}`] : []));
  for (const [name, all] of [["link", p.links], ["draft", p.drafts], ["work", p.work], ["round", p.rounds]] as const) keys.push(...Object.keys(all).map((k) => `${name}.${k}`));
  for (const [id, days] of Object.entries(p.drillDays)) keys.push(...days.map((d) => `drill.${id}.${d}`));
  for (const [id, points] of Object.entries(p.projects)) keys.push(...points.map((i) => `project.${id}.${i}`));
  for (const [lesson, steps] of Object.entries(p.builds)) keys.push(...Object.keys(steps).map((s) => `build.${lesson}.${s}`));
  for (const [lesson, steps] of Object.entries(p.gaps)) for (const [step, g] of Object.entries(steps)) keys.push(...Object.keys(gapParts(`gaps.${lesson}.${step}`, g)));
  return { ...p, plans, marks, kept, rounds, times: Object.fromEntries(keys.map((k) => [k, to])), cleared: { at, day: dayKey(), to } };
}

/** The record after "Start over" or an import. `now` is what the site has then, and `old` is the record from before it. `replaced` has the kept texts of the file. */
export function afterClear(old: Progress, now: Progress, at: number, replaced?: Progress["kept"]): Progress {
  // Without `replaced`, the texts of drills and builds stay, and so does what belongs to them.
  const kept = replaced ?? Object.fromEntries(Object.entries(old.kept).filter(([key]) => key.startsWith("work.")));
  const texts = replaced ? at : old.cleared?.texts;
  const stays = Object.keys(now.work).length || Object.keys(kept).length || !isEqual({ ...toCore(now), work: {} }, { ...nothing(), work: {} });
  const p = stays ? renewed({ ...now, kept }, at) : { ...empty(), cleared: { at, day: dayKey() } };
  return clean({ ...p, cleared: { ...p.cleared, ...(texts ? { texts } : {}) }, undone: old.undone })!;
}
/** The record after the undo of the clear at `cut`: the one from `before` it, with what the reader did since. A text from before it that has a newer one in its box is kept. */
export const afterUndo = (before: Progress, now: Progress, cut: number): Progress => mergeProgress({ ...before, undone: [cut] }, now, {});
