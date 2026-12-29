/** What the lesson on A/B tests and its pictures read from the simulation, and the say values. */
import data from "../../data/abtest.json";

export const { solved: SOLVED, sale: SALE, luck: LUCK, aa: AA, chats: CHATS, hash: HASH, size: SIZE, few: FEW, peek: PEEK, guard: GUARD, run: RUN } = data;

/** The planned users in each group, and how far luck goes there. */
export const PLAN = PEEK.a_day * PEEK.days;
export const LUCK_PLAN = LUCK["4305"].toFixed(0);

/** Say: the chats of three users, and how many of each user's chats needed a person. */
export const PEOPLE = [{ name: "Ana", chats: 8, person: 0 }, { name: "Ben", chats: 1, person: 1 }, { name: "Cara", chats: 1, person: 1 }];
const all = PEOPLE.reduce((n, p) => n + p.chats, 0), bad = PEOPLE.reduce((n, p) => n + p.person, 0);
export const COUNTED = { chats: all, solved: all - bad, share: Math.round((100 * (all - bad)) / all), users: PEOPLE.length, userSolved: PEOPLE.filter((p) => !p.person).length };

/** Say: thumbs from the users who click. Of 100 users, so many click, and so many of those click "up". */
const click = [30, 10], up = [70, 80];
export const THUMBS = { click, up, all: up.map((u, i) => Math.round((u * click[i]!) / 100)), down: up.map((u, i) => Math.round(((100 - u) * click[i]!) / 100)) };

/** Say: a test whose two groups ended with different sizes. */
const a = 4300, b = 3900;
export const LOST = { a, b, all: a + b, apart: a - b, root: Math.round(Math.sqrt(a + b)) };

/** The calculation of the size, with its say values. */
const p = SOLVED / 100, gain = SIZE.gain / 100;
export const BY_HAND = { p, q: (1 - p).toFixed(1), gain, top: 16 * p * (1 - p), bottom: gain * gain };

/** Say: a real gap with few users, calculated by hand. */
const share = 66, q = share / 100;
const one = (x: number) => (x * (1 - x)) / FEW.each;
const error = Math.sqrt(one(p) + one(q));
const points = (x: number) => Math.round(x).toString().replace("-", "−");
export const REAL = {
  share, p: q, q: (1 - q).toFixed(2), gap: share - SOLVED,
  old: one(p).toFixed(4), new: one(q).toFixed(4), both: (one(p) + one(q)).toFixed(4),
  root: error.toFixed(3), error: (100 * error).toFixed(1),
  low: points(share - SOLVED - 200 * error), high: points(share - SOLVED + 200 * error),
};

/** Say: an app with so many new users a month, and a test of two months. */
const users = 400, months = 2, each = (users * months) / 2;
export const MONTHS = { users, each, range: Math.round(200 * Math.sqrt((2 * p * (1 - p)) / each)) };

/** Say: the guard on one day of the test. */
const day = 4, graded = GUARD.graded * day, old = 4, now = 11;
const part = (n: number) => (n / graded) * (1 - n / graded) / graded;
export const DAY4 = { day, graded, old, new: now, gap: (100 * (now - old)) / graded, limit: (100 * GUARD.errors * Math.sqrt(part(old) + part(now))).toFixed(1) };
