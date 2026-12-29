/** What the lesson on A/B tests and its pictures read from the simulation, and the say values. */
import data from "../../data/abtest.json";

export const { solved: SOLVED, sale: SALE, luck: LUCK, chats: CHATS, hash: HASH, size: SIZE, few: FEW, peek: PEEK, run: RUN } = data;

/** Say: the chats of three users, and how many of each user's chats needed a person. */
export const PEOPLE = [{ name: "Ana", chats: 8, person: 0 }, { name: "Ben", chats: 1, person: 1 }, { name: "Cara", chats: 1, person: 1 }];
const all = PEOPLE.reduce((n, p) => n + p.chats, 0), bad = PEOPLE.reduce((n, p) => n + p.person, 0);
export const COUNTED = { chats: all, solved: all - bad, share: Math.round((100 * (all - bad)) / all), users: PEOPLE.length, userSolved: PEOPLE.filter((p) => !p.person).length };

/** The calculation of the size and of the range, with their say values. */
const p = SOLVED / 100, gain = SIZE.gain / 100;
export const BY_HAND = {
  p, gain,
  top: 16 * p * (1 - p),
  bottom: gain * gain,
  /** One group's part of the range, and both parts together. */
  one: (p * (1 - p)) / FEW.each,
  both: (2 * p * (1 - p)) / FEW.each,
  /** New users a day, for the time that a test takes. */
  daily: 1000,
};
