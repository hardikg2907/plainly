export interface Dot { id: string; name: string; /** From 0 to 1. */ x: number; y: number; side: "left" | "right" | "above" | "below"; asks?: boolean; /** A place where the point would be, drawn as a dashed ring. */ ghost?: boolean }
export interface Drawing { dots: Dot[]; lines: { from: string; to: string; bad?: boolean }[] }

const pair = (a: [number, number], b: [number, number], c: [number, number], lines: Drawing["lines"] = []): Drawing => ({
  lines,
  dots: [
    { id: "a", name: "Where is my package?", x: a[0], y: a[1], side: "above", asks: true },
    { id: "b", name: "My order has not arrived", x: b[0], y: b[1], side: "below", asks: true },
    { id: "c", name: "How do I change my password?", x: c[0], y: c[1], side: "below" },
  ],
});
/** Before the training, after the first pair, and after the text that does not belong to it. */
export const PAIRS: Drawing[] = [
  pair([0.3, 0.12], [0.66, 0.42], [0.42, 0.72]),
  pair([0.42, 0.28], [0.5, 0.4], [0.42, 0.72], [{ from: "a", to: "b" }]),
  pair([0.42, 0.28], [0.5, 0.4], [0.62, 0.94], [{ from: "a", to: "b" }]),
];

const names = { lost: "Lost deliveries", size: "Parcel size limits", costs: "Shipping costs", gifts: "Gift cards", refund: "Refund policy", session: "Session problems" };
type Side = Dot["side"];
type Map = Record<keyof typeof names, [number, number, Side]>;
const OLD: Map = { lost: [0.16, 0.22, "above"], size: [0.2, 0.6, "right"], costs: [0.02, 0.88, "right"], gifts: [0.42, 0.48, "left"], refund: [0.5, 0.08, "right"], session: [0.86, 1, "left"] };
const NEW: Map = { lost: [0.86, 0.6, "left"], size: [0.55, 1, "left"], costs: [0.1, 0.88, "right"], gifts: [0.12, 0.2, "right"], refund: [0.08, 0.44, "right"], session: [0.9, 0.02, "left"] };
const map = (places: Map, q: [number, number, Side], to: string, bad?: boolean): Drawing => ({
  lines: [{ from: "q", to, bad }],
  dots: [...(Object.keys(names) as (keyof typeof names)[]).map((id) => ({ id, name: names[id], x: places[id][0], y: places[id][1], side: places[id][2] })), { id: "q", name: "The query", x: q[0], y: q[1], side: q[2], asks: true }],
});
const mixed = map(OLD, [0.8, 0.76, "left"], "session", true);
/** One model for all, a new one only for the query, the new one for all, and then where the new one would put a page of the second picture. */
export const MODELS: Drawing[] = [
  map(OLD, [0.24, 0.32, "right"], "lost"), mixed, map(NEW, [0.8, 0.76, "left"], "lost"),
  { ...mixed, dots: [...mixed.dots, { id: "lost-new", name: "Lost deliveries,\nnew place", x: 0.76, y: 0.5, side: "above", ghost: true }] },
];
