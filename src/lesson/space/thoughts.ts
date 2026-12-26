import { TALL } from "./layout";
import { ALL_PAGES, PAGES, QUESTIONS } from "./space.data";

const LOST = "lost-deliveries", SIZE = "parcel-size", GUARANTEE = "warranty";
export const PARCEL = 0, LAMP = 5;
export const LAMPS = ["sku-4471", "sku-4417", "sku-4741"];

/** How the picture stands at one thought. */
export interface Thought {
  mode: "map" | "fan";
  /** The question in the picture, by its place in QUESTIONS. */
  q?: number;
  /** Where the question is: with the model, on its way to the map, or at its place. */
  asked?: "model" | "lands";
  /** Keeps the room of the question free, so that the map does not move when the question comes. */
  head?: boolean;
  /** Only these pages are there. */
  only?: string[];
  names?: string[];
  lines?: string[];
  /** Shows the scores behind the names, and the scale. */
  scores?: boolean;
  /** The right page, when it is not the closest one. */
  good?: string;
  /** Each named point carries the place of its page in the result list. */
  ranked?: boolean;
  note?: string;
  /** The points move first, and names and lines come after this time. */
  after?: number;
}

const REAL = "Scores from the model embeddinggemma.";
export const SHARE = `These are ${PAGES.length} of the ${ALL_PAGES} help pages.`;
/** A few pages with their names, so that the reader sees what stands close together. */
const FEW = ["shipping-costs", "countries", "gift-cards"];
/** The lesson goes through these pictures in this order. */
export const THOUGHTS: Thought[] = [
  { mode: "map", names: FEW, note: SHARE },
  { mode: "map", names: LAMPS, note: SHARE },
  { mode: "map", head: true },
  { mode: "map", q: PARCEL, asked: "model" },
  { mode: "map", q: PARCEL, asked: "lands" },
  { mode: "fan", q: PARCEL },
  { mode: "fan", q: PARCEL, names: [LOST], lines: [LOST] },
  { mode: "fan", q: PARCEL, names: [LOST], lines: [LOST], scores: true, note: REAL },
  { mode: "fan", q: PARCEL, names: [LOST, SIZE], lines: [LOST, SIZE], scores: true },
  { mode: "fan", q: LAMP, names: LAMPS, lines: LAMPS, after: 850, ranked: true },
  { mode: "fan", q: LAMP, names: [...LAMPS, GUARANTEE], lines: [...LAMPS, GUARANTEE], good: GUARANTEE, ranked: true },
  { mode: "fan", q: LAMP, names: QUESTIONS[LAMP]!.five, lines: QUESTIONS[LAMP]!.five, good: GUARANTEE, ranked: true },
];

const drawn = (ids: string[]) => [...new Set(ids)].filter((id) => PAGES.some((p) => p.id === id));
/** The closest page and the right one, which are often the same. */
export const firstAndRight = (q: number) => drawn([QUESTIONS[q]!.firstId, QUESTIONS[q]!.right]);
/** Every page that gets a name next to this question in the lesson, and if a score ever stands behind it. */
export function namedIn(q: number) {
  const own = THOUGHTS.filter((t) => t.mode === "fan" && t.q === q);
  return { names: drawn(own.flatMap((t) => t.names ?? [])), scores: own.some((t) => t.scores) };
}
/** The room above the points. On a phone a long question needs two lines, and the model stands under it. */
export const headRoom = (width: number, fan: boolean) => (width >= TALL ? 78 : fan ? 84 : 128);
