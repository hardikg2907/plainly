import { build, type Link, LONG_LIST, SHORT_LIST, type Step } from "./walk-map";

export const MAP = build();
/** The pieces that the text names: A is where the first walk stops, B is the closest one, and C is close too, but the short list never meets it. */
const [B, A, C] = MAP.close as [number, number, number];
const names = [A, B, C, ...MAP.few.steps.flatMap((s) => s.list), ...MAP.many.list].filter((id, i, all) => all.indexOf(id) === i);
const named = (id: number) => ({ id, name: String.fromCharCode(65 + names.indexOf(id)) });

/** One moment of the search on the lower layer: what is compared, and what stands in the list. */
export interface Near { seen: number[]; old: Link[]; fresh: Link[]; names: { id: number; name: string }[]; list: { id: number; name: string }[]; done: number[]; room: number; ring?: { id: number; bad?: boolean } }
const links = (steps: Step[]) => steps.flatMap((s) => s.fresh.map((f): Link => [s.from, f]));
/** The list after `count` steps. The links of the steps after `before` are new. */
const moment = (steps: Step[], count: number, before: number, room: number, ring?: Near["ring"]): Near => {
  const done = steps.slice(0, count), list = done.at(-1)!.list.map(named);
  return { seen: [MAP.landing, ...done.flatMap((s) => s.fresh)], old: links(steps.slice(0, before)), fresh: links(steps.slice(before, count)), names: ring && !list.some((r) => r.id === ring.id) ? [...list, named(ring.id)] : list, list, done: done.map((s) => s.from), room, ring };
};
const { one, few, many } = MAP, back = one.steps.length;
export const NEAR: Near[] = [
  { ...moment(one.steps, back, 0, 1, { id: B }), old: one.path.slice(1).map((b, i): Link => [one.path[i]!, b]), fresh: [], names: [A, B].map(named), list: [] },
  moment(few.steps, back, back, SHORT_LIST),
  moment(few.steps, back + 1, back, SHORT_LIST),
  moment(few.steps, few.steps.length, back + 1, SHORT_LIST, { id: B }),
  moment(few.steps, few.steps.length, few.steps.length, SHORT_LIST, { id: C, bad: true }),
  moment(many.steps, many.steps.length, few.steps.length, LONG_LIST, { id: C }),
];
