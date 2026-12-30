import { addDays } from "../lib/dates";
import { gapParts } from "./gap-parts";
import { clean, empty, type Draft, GAPS, type Gaps, type Kept, MAX_KEPT, MAX_MARKS, MAX_UNDONE, type Mark, type Progress, type Work } from "./progress-data";

/*
 * Joins two records of one reader. A record is taken apart into small items, the better one of each item stays,
 * and the record is put together again. So the order and the grouping of the merges change nothing.
 *
 * Keys in `times`:
 *   day.<day>   done.<lesson>.<day>   plan (chosen before the first study day)   plan.<first day>
 *   lesson.<lesson>, and lesson.<lesson>.<n>.<beat>.<step> for a place that is less far but newer
 *   build.<lesson>.<step>, and build.<lesson>.<step>.shown for a solution that was opened after the tests passed
 *   gaps.<lesson>.<step> with .<part>, .<part>.<gap> or .<part>.shown behind it
 *   draft.<key>   work.<id>   kept.<key>.<at>   round.<lesson>   project.<id>.<point>   link.<id>   drill.<id>.<day>
 */

const DAY = 86_400_000;
/** The times of days go after 60 days, because then the day itself says enough. */
const KEEP = 60 * DAY;

type Order = readonly (number | string)[];
interface Item {
  /** The moment, or 0 when nobody knows it. */
  t: number;
  /** Nothing when the entry is gone. */
  v: unknown;
  /** The day, for an entry that can live without a time. */
  day?: string;
  /** The larger one stays. Without it, the later one stays, then one that is there, and then the larger text. */
  order?: Order;
}
type Items = Map<string, Item>;

const text = (v: unknown) => JSON.stringify(v) ?? "";
/** For keys that come from outside: it holds only what was put into it. */
const dict = <T>() => Object.create(null) as Record<string, T>;
const own = <T>(all: Record<string, T>, key: string): T | undefined => (Object.hasOwn(all, key) ? all[key] : undefined);
function compare(a: Order, b: Order) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! > b[i]! ? 1 : -1;
  return 0;
}
/** Above 0 when `a` stays. A text of the whole entry costs time, so it is made only when nothing else decides. */
function better(a: Item, b: Item) {
  if (a.order && b.order) return compare(a.order, b.order);
  // The text of a gone entry is empty, and so the smallest.
  return a.t - b.t || (a.v === b.v ? 0 : compare([text(a.v)], [text(b.v)]));
}
function put(all: Items, key: string, item: Item) {
  const old = all.get(key);
  if (!old || better(item, old) > 0) all.set(key, item);
}
const number = (day: string) => Number(day.replaceAll("-", ""));
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
/** A time of 0 makes the day decide. Its end is not the same everywhere on earth. */
const endOf = (day: string) => Date.parse(day) + 2 * DAY;
/** The answer without its moment. */
const bare = ({ at: _, ...m }: Mark) => text(m);
const byMoment = (a: Mark, b: Mark) => compare([a.day, a.at ?? 0], [b.day, b.at ?? 0]) || compare([bare(a)], [bare(b)]);
const START = text(empty().planDays);
/** A place without `n` comes from a lesson that was finished, where the reader can go back on purpose. */
const placeOrder = (n: number, beat: number, t: number, step: string): Order => (n < 0 ? (t ? [1, 0, 0, t, step, beat] : [-1, step ? 1 : 0, beat, 0, step, 0]) : [0, n, beat, t, step, 0]);

function take(record: Progress): Items {
  const p = clean(record)!, all: Items = new Map(), { times } = p;
  const add = (key: string, v: unknown, more: Partial<Item> = {}, t = times[key] ?? 0) => put(all, key, { t, v, ...more });

  for (const day of p.activeDays) add(`day.${day}`, 1, { day });

  const changes = [...p.plans, { until: "", days: p.planDays }].map(({ days }, i) => ({ from: p.plans[i - 1]?.until ?? "", days }));
  for (const { from, days } of changes) {
    const t = times[from ? `plan.${from}` : "plan"] ?? 0, order: Order = [t, text(days) === START ? 0 : 1, text(days)];
    // A plan from before the first study day begins on the day of the choice, so it changes no old run of another device.
    if (from || t) add(`plan.${from || dayOf(t)}`, days, { order }, t);
    else if (order[1]) add("plan.", days, { order });
  }

  const timed = new Set(Object.keys(times).filter((k) => k.startsWith("done.")).map((k) => k.split(".")[1]));
  for (const [id, { done, step, beat = 0, n = -1 }] of Object.entries(p.lessons)) {
    const t = times[`lesson.${id}`] ?? 0;
    if (done) add(`done.${id}.${done}`, 1, { day: done }, times[`done.${id}.${done}`] ?? (step || timed.has(id) ? 0 : t));
    add(`lesson.${id}|${n}.${beat}.${step}`, 1, {}, t);
  }

  for (const [q, list] of Object.entries(p.marks)) {
    const equal = dict<number>();
    for (const m of list) {
      const content = bare(m), n = equal[content] = (equal[content] ?? 0) + 1;
      // The number of equal answers counts the ones without a time too.
      add(`mark.${q}|${content}`, n, { day: m.day, order: [n] }, 0);
      if (m.at) add(`mark.${q}|${content}|${m.at}`, m, {}, m.at);
    }
  }
  for (const [q, due] of Object.entries(p.due)) {
    const marks = [...(own(p.marks, q) ?? [])].sort(byMoment), cold = marks.findLast((m) => m.kind === "cold"), last = marks.at(-1);
    const order = [-number(due.day), -due.gap];
    if (cold) add(`due.${q}|cold`, due, { day: cold.day, order: [cold.day, cold.at ?? 0, ...order] }, cold.at ?? 0);
    // An answer from a lesson says itself when its question comes back.
    else if (due.gap || !marks.some((m) => firstReturn(m) === due.day)) add(`due.${q}|other`, due, { day: last?.day, order }, last?.at ?? 0);
  }

  for (const [id, days] of Object.entries(p.drillDays)) for (const day of days) add(`drill.${id}.${day}`, 1, { day });
  for (const [id, day] of Object.entries(p.drills)) add(`drill.${id}.${day}`, 1, { day }, times[`drill.${id}.${day}`] ?? times[`drill.${id}`]);
  for (const [id, points] of Object.entries(p.projects)) for (const i of points) add(`project.${id}.${i}`, 1);
  for (const [id, link] of Object.entries(p.links)) add(`link.${id}`, link);
  for (const [key, draft] of Object.entries(p.drafts)) add(`draft.${key}`, draft);
  for (const [id, work] of Object.entries(p.work)) add(`work.${id}`, work);
  for (const [key, list] of Object.entries(p.kept)) for (const k of list) add(`kept.${key}.${k.at}`, k);
  for (const [id, { days, ...place }] of Object.entries(p.rounds)) {
    add(`round.${id}`, place);
    for (const d of days) add(`round.${id}|${d.day}`, d, { day: d.day }, d.at ?? 0);
  }
  for (const [lesson, steps] of Object.entries(p.builds)) for (const [step, how] of Object.entries(steps)) add(`build.${lesson}.${step}|${how}`, 1, {}, times[`build.${lesson}.${step}`]);
  for (const [lesson, steps] of Object.entries(p.gaps)) for (const [step, g] of Object.entries(steps)) for (const [key, v] of Object.entries(gapParts(`gaps.${lesson}.${step}`, g))) add(key, v);

  for (const [key, t] of Object.entries(times)) {
    const [kind, id, a, b, c = ""] = key.split(".");
    if (/^(draft|work|project|link|kept|gaps)$/.test(kind!)) { if (!all.has(key)) add(key, undefined); }
    else if (kind === "done" && a) add(key, 1, { day: a });
    else if (kind === "lesson" && b) add(`lesson.${id}|${a}.${b}.${c}`, 1, {}, t);
    else if (kind === "build" && b) add(`build.${id}.${a}|shown`, 1, {}, t);
  }
  return all;
}
/** The day when the question of a finished lesson comes back. */
const firstReturn = (m: Mark) => (m.kind === "lesson" ? addDays(m.day, GAPS[0]!) : null);

/** Puts the items together. `rest` has what is no item. */
function build(items: Items, rest: Pick<Progress, "started" | "cleared" | "undone">): Progress {
  const p: Progress = { ...empty(), ...rest }, now = Date.now();
  for (const name of ["lessons", "marks", "due", "drills", "drillDays", "projects", "links", "drafts", "rounds", "builds", "gaps", "times", "work", "kept"] as const) p[name] = dict<never>();
  const { times } = p;
  const places: Record<string, { t: number; order: Order; n: number; beat: number; step: string; key: string }[]> = dict(), finished = dict<string>();
  const equal: { q: string; content: string; n: number }[] = [], timed = dict<number>(), due = dict<Progress["due"][string]>(), plans: { from: string; days: number[] }[] = [];
  for (const [key, { t, v, day }] of [...items].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const bar = key.indexOf("|"), name = bar < 0 ? key : key.slice(0, bar), more = bar < 0 ? "" : key.slice(bar + 1);
    const [kind, id = "", a = "", b, c] = name.split(".");
    const passed = kind === "build" && items.has(`${name}|passed`);
    if (kind === "build" && passed && more === "shown") {
      if (t > items.get(`${name}|passed`)!.t) times[`${name}.shown`] = t;
      continue;
    }
    if (t && kind !== "mark" && kind !== "due" && kind !== "lesson" && !(kind === "round" && more) && !((kind === "day" || kind === "drill") && t < now - KEEP && t < endOf(day!))) times[name] = t;
    if (v === undefined) continue;
    if (kind === "day") p.activeDays.push(id);
    else if (kind === "plan") plans.push({ from: id, days: v as number[] });
    else if (kind === "done") { if (!finished[id] || a < finished[id]) finished[id] = a; }
    else if (kind === "lesson") {
      const [, n, beat, step] = /^(-?\d+)\.(\d+)\.(.*)$/.exec(more)!;
      (places[id] ??= []).push({ t, order: placeOrder(Number(n), Number(beat), t, step!), n: Number(n), beat: Number(beat), step: step!, key: more });
    } else if (kind === "mark") {
      if (day) equal.push({ q: id, content: more, n: v as number });
      else {
        const same = key.slice(0, key.lastIndexOf("|"));
        timed[same] = (timed[same] ?? 0) + 1;
        (p.marks[id] ??= []).push(v as Mark);
      }
    } else if (kind === "due") due[`${id}|${more}`] = v as Progress["due"][string];
    else if (kind === "drill") { (p.drillDays[id] ??= []).push(a); p.drills[id] = a; }
    else if (kind === "project") (p.projects[id] ??= []).push(Number(a));
    else if (kind === "link") p.links[id] = v as string;
    else if (kind === "draft") p.drafts[id] = v as Draft;
    else if (kind === "work") p.work[name.slice(5)] = v as Work;
    else if (kind === "kept") (p.kept[name.slice(5, name.lastIndexOf("."))] ??= []).push(v as Progress["kept"][string][number]);
    else if (kind === "round") {
      const r = p.rounds[id] ??= { step: 0, picks: [], days: [] };
      if (more) r.days.push(v as (typeof r.days)[number]);
      else Object.assign(r, v);
    } else if (kind === "build") (p.builds[id] ??= dict())[a] = more as "passed" | "shown";
    else if (kind === "gaps") {
      const g: Gaps = (p.gaps[id] ??= dict())[a] ??= { at: 0, typed: [], right: [], shown: [] };
      const fill = (list: string[][], i: number) => { while (list.length <= i) list.push([]); return list[i]!; };
      if (!b) { g.at = parseInt(v as string, 10); if ((v as string).endsWith("a")) g.alone = true; }
      else if (!c) { fill(g.right, Number(b)); g.right[Number(b)] = v as string[]; }
      else if (c === "shown") g.shown.push(Number(b));
      else { const texts = fill(g.typed, Number(b)); while (texts.length < Number(c)) texts.push(""); texts[Number(c)] = v as string; }
    }
  }

  plans.sort((x, y) => (x.from < y.from ? -1 : 1));
  for (const { from, days } of plans) {
    if (from) p.plans.push({ until: from, days: p.planDays });
    p.planDays = days;
  }

  for (const id of new Set([...Object.keys(places), ...Object.keys(finished)])) {
    const list = (places[id] ?? []).sort((x, y) => compare(y.order, x.order)), main = list[0];
    p.lessons[id] = { step: main?.step ?? "", done: finished[id] ?? null, ...(main?.beat ? { beat: main.beat } : {}), ...(main && main.n >= 0 ? { n: main.n } : {}) };
    if (main?.t) times[`lesson.${id}`] = main.t;
    // A newer place that is less far can still be needed, when a "Start over" takes the far one away.
    let newest = main?.t ?? 0;
    for (const x of list.slice(1)) if (x.t > newest) times[`lesson.${id}.${x.key.replace(/\.$/, "")}`] = newest = x.t;
  }

  for (const { q, content, n } of equal) for (let i = timed[`mark.${q}|${content}`] ?? 0; i < n; i++) (p.marks[q] ??= []).push(JSON.parse(content) as Mark);
  for (const all of Object.values(p.marks)) {
    all.sort(byMoment);
    if (all.length > MAX_MARKS) all.splice(1, all.length - MAX_MARKS);
  }
  for (const q of new Set([...Object.keys(p.marks), ...Object.keys(due).map((k) => k.slice(0, k.indexOf("|")))])) {
    // The answers stand in order, so the first one from a lesson has the earliest day.
    const lesson = p.marks[q]?.find((m) => m.kind === "lesson"), other = due[`${q}|other`];
    const next = due[`${q}|cold`] ?? [...(lesson ? [{ day: firstReturn(lesson)!, gap: 0 }] : []), ...(other ? [other] : [])].sort((x, y) => compare([x.day, x.gap], [y.day, y.gap]))[0];
    if (next) p.due[q] = next;
  }
  for (const [key, list] of Object.entries(p.kept)) for (const { at } of list.sort((x, y) => y.at - x.at).slice(MAX_KEPT)) delete times[`kept.${key}.${at}`];

  const first = p.activeDays[0];
  if (first && (!p.started || first < p.started)) p.started = first;
  // The same form as after loading, so that equal records have equal texts.
  return clean({ ...p, times: Object.fromEntries(Object.entries(times).sort(([a], [b]) => (a < b ? -1 : 1))) })!;
}

/** The same answer as `includes`, in a steady time. */
function holds(all: string, part: string) {
  if (part.length > all.length) return false;
  const back = new Uint16Array(part.length);
  for (let i = 1, n = 0; i < part.length; i++) {
    while (n && part[i] !== part[n]) n = back[n - 1]!;
    back[i] = part[i] === part[n] ? ++n : n;
  }
  for (let i = 0, n = 0; i < all.length; i++) {
    while (n && all[i] !== part[n]) n = back[n - 1]!;
    if (all[i] === part[n] && ++n === part.length) return true;
  }
  return false;
}
const written = (item: Item) => (item.v as Work | undefined)?.text ?? "";
/** Keeps a text that lost against one that did not grow from it. `base` has the time of the text that the sender knew. */
function keep(all: Items, a: Items, b: Items, base: Record<string, number>, marks: (q: string) => Mark[]) {
  const kept = new Map<string, Set<string>>();
  for (const [key, item] of all) if (key.startsWith("kept.")) {
    const name = key.slice(5, key.lastIndexOf("."));
    kept.set(name, (kept.get(name) ?? new Set()).add(written(item)));
  }
  for (const [key, mine] of b) {
    if (!/^(draft|work)\./.test(key)) continue;
    const stored = a.get(key);
    if (!stored || stored.t <= (own(base, key) ?? -1)) continue;
    const [older, newer] = better(stored, mine) > 0 ? [mine, stored] : [stored, mine], old = written(older);
    // A place in a list of jobs looks like "2:01", and nobody wrote that. A finished answer stands in its mark.
    if (!old.trim() || holds(written(newer), old) || /^\d:\d*$/.test(old) || kept.get(key)?.has(old) || (/^draft\.[lcei]-/.test(key) && marks(key.slice(8)).some((m) => holds(m.text, old)))) continue;
    let at = older.t;
    const place = () => `kept.${key}.${at}`;
    while (all.has(place()) && written(all.get(place())!) !== old && all.get(place())!.v) at++;
    const { on } = older.v as Work;
    put(all, place(), { t: newer.t, v: { text: old, at, ...(on === undefined ? {} : { on }) } });
  }
}

type Clear = Progress["cleared"];
/** The later one. The time of the last one that took the texts goes along, also from the earlier one. */
function later(a: Clear, b: Clear, undone: number[]): Clear {
  const last = !a || !b ? a ?? b : compare([a.at, a.day], [b.at, b.day]) < 0 ? b : a;
  if (!last) return null;
  const { texts: _, ...rest } = last, texts = Math.max(0, ...[a?.texts, b?.texts].filter((t) => t !== undefined && !undone.includes(t)) as number[]);
  return { ...rest, ...(texts ? { texts } : {}) };
}

/**
 * The same in both orders and when it is done twice. Only the server gives `base`: the time of each text that the sender last got.
 * Then `a` is the stored record, and a text that would be lost goes into `kept`.
 */
export function mergeProgress(a: Progress, b: Progress, base?: Record<string, number>): Progress {
  const undone = [...new Set([...a.undone, ...b.undone])].sort((x, y) => y - x).slice(0, MAX_UNDONE);
  const valid = (p: Progress) => (p.cleared && undone.includes(p.cleared.at) ? null : p.cleared), cleared = later(valid(a), valid(b), undone);
  let started: string | null = null;
  const [mine, theirs] = [a, b].map((p) => {
    const items = take(p), own = valid(p), gone = p.cleared && !own ? p.cleared : null;
    const old = (key: string, { t, v, day }: Item) => cleared && own?.at !== cleared.at && (!(t ? t > cleared.at : day && day > cleared.day) || (key.startsWith("kept.") && v && (v as Kept).at <= cleared.at));
    for (const [key, item] of items) {
      // The first part is what came with an import that was undone.
      if (!(gone?.to && item.t > gone.at && item.t <= gone.to) && !old(key, item)) continue;
      items.delete(key);
      if (!key.startsWith("mark.") || !item.t) continue;
      const equal = key.slice(0, key.lastIndexOf("|")), n = (items.get(equal)?.v as number | undefined ?? 0) - 1;
      if (n > 0) items.set(equal, { ...items.get(equal)!, v: n, order: [n] });
      else items.delete(equal);
    }
    if (p.started && !gone?.to && (!cleared || own?.at === cleared.at) && (!started || p.started < started)) started = p.started;
    return items;
  }) as [Items, Items];
  const all: Items = new Map(mine);
  for (const [key, item] of theirs) put(all, key, item);
  if (base) keep(all, mine, theirs, base, (q) => [...(own(a.marks, q) ?? []), ...(own(b.marks, q) ?? [])]);
  return build(all, { started, cleared, undone });
}

/** The entries that are newer than `time`, and everything for 0. Null when there is nothing. */
export function since(p: Progress, time: number): Progress | null {
  const { started, cleared, undone } = p, items = take(p);
  // The time of an old day is dropped, so the day itself says if it can be newer.
  const dropped = (key: string, { t, day }: Item) => !t && /^(day|drill)\./.test(key) && Date.parse(day!) < Date.now() - KEEP + DAY && endOf(day!) > time;
  const equal = new Set([...items].flatMap(([key, { t }]) => (key.startsWith("mark.") && t > time ? [key.slice(0, key.lastIndexOf("|"))] : [])));
  if (time > 0) for (const [key, item] of items) if (item.t <= time && !equal.has(key) && !dropped(key, item)) items.delete(key);
  return items.size || (cleared?.at ?? 0) > time || (!time && started) ? build(items, { started, cleared, undone }) : null;
}

const count = (p: Progress) => [
  ...Object.entries(p.lessons).filter(([, l]) => l.done).map(([id]) => [`lesson ${id}`, 1] as const),
  ...Object.entries(p.marks).map(([q, list]) => [`answers ${q}`, list.length] as const),
  ...p.activeDays.map((day) => [`day ${day}`, 1] as const),
  ...Object.keys(p.drills).map((id) => [`drill ${id}`, 1] as const),
];
/** The newest time in it. */
export const latest = (p: Progress) => [
  ...Object.values(p.times), ...Object.values(p.marks).flat().map((m) => m.at ?? 0), ...Object.values(p.rounds).flatMap((r) => r.days.map((d) => d.at ?? 0)), p.cleared?.at ?? 0, p.undone[0] ?? 0,
].reduce((x, y) => Math.max(x, y), 0);
/** Is a finished lesson, an answer, a study day or a finished drill missing in `after`? After a newer "Start over", nothing counts as missing. */
export function fewer(before: Progress, after: Progress): boolean {
  if ((after.cleared?.at ?? 0) > (before.cleared?.at ?? 0)) return false;
  const have = new Map(count(after));
  return count(before).some(([what, n]) => (have.get(what) ?? 0) < Math.min(n, MAX_MARKS));
}
