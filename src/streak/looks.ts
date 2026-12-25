/** What a run of this length looks like. A longer run has a larger and richer fire. */
export interface Look {
  /** Strength of the light and of the movement. */
  k: number;
  embers: number;
  rings: number;
  /** How far the air bends the flame. */
  wild: number;
  /** The blue-white heart, from 0 to 1. */
  blue?: number;
  /** Two more flames at the sides, as a part of the size of the first one. */
  sides?: number;
  tall?: number;
  /** The floor burns too. */
  floor?: true;
  /** Sizes in rem: the flame, the flame on a phone, and the number. */
  size: number;
  phone: number;
  number: number;
}

const FIRST: Look = { k: 0.62, embers: 70, rings: 1, wild: 0.72, size: 12.5, phone: 7.5, number: 7.25 };
const USUAL: Look = { k: 1, embers: 170, rings: 1, wild: 1, size: 18, phone: 9.5, number: 7.25 };
const BIG: Record<number, Look> = {
  5: { k: 1.16, embers: 280, rings: 2, wild: 1.12, size: 20.5, phone: 10, number: 8 },
  10: { k: 1.3, embers: 430, rings: 3, wild: 1.25, sides: 0.36, tall: 1.06, size: 21.5, phone: 8.5, number: 8.4 },
  25: { k: 1.42, embers: 620, rings: 3, wild: 1.3, blue: 0.85, sides: 0.4, tall: 1.2, size: 22, phone: 8.5, number: 8.4 },
  50: { k: 1.5, embers: 800, rings: 4, wild: 1.35, blue: 1, sides: 0.44, tall: 1.42, floor: true, size: 22.5, phone: 8.5, number: 8.4 },
};

/** Day 1, 5, 10, 25 and 50 have their own fire, and after that every 25 days. All other days look alike. */
export const lookOf = (n: number): Look => (n === 1 ? FIRST : BIG[n] ?? (n > 50 && n % 50 === 0 ? BIG[50] : n > 50 && n % 25 === 0 ? BIG[25] : undefined) ?? USUAL);
/** A big day takes its time. */
export const isBig = (n: number) => lookOf(n) !== FIRST && lookOf(n) !== USUAL;

/** The flame of the icon set, so that the fire has the shape that the reader knows from the menu. */
export const FLAME = "M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4";
