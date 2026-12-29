/** What the lesson on live monitoring and its pictures read from the simulation, the published numbers and the say values. */
import data from "../../data/live.json";

export const { normal: NORMAL, fell: FELL, less: LESS, window: WINDOW, errors: ERRORS, span: SPAN, tries: TRIES, sizes: SIZES, naive: NAIVE, rules: RULES, week: WEEK, small: SMALL_FALL, day: DAY, both: BOTH, choose: CHOOSE, moving: MOVING, judge: JUDGE, group: GROUP, cases: CASES, series: SERIES } = data;

const error = (share: number, graded: number) => Math.sqrt((share * (1 - share)) / graded);
/** The line under which the rule sends an alert, for `graded` replies. */
const lineFor = (graded: number) => NORMAL - ERRORS * error(NORMAL, graded);

/** Say numbers: 100 graded replies in a day, and a week of them. */
export const HAND = { graded: 100, error: error(NORMAL, 100), line: lineFor(100), week: 700, weekLine: lineFor(700), busy: [87, 93] };
/** Say numbers: a language with few graded replies, and its line over 7 days. */
export const FEW = { graded: 10, line: lineFor(10 * WINDOW), fall: 0.7 };
/** Say numbers: 86 of 100 replies pass, for the range in the build. */
export const RANGE = { passed: 86, graded: 100 };

/** Say numbers: complaints and chats of two months. */
export const COMPLAINTS = { february: [30, 10000], march: [60, 10000] } as const;
const perThousand = ([complaints, chats]: readonly [number, number]) => Math.round((complaints / chats) * 10000) / 10;
export const PER = { february: perThousand(COMPLAINTS.february), march: perThousand(COMPLAINTS.march) };

/** Say numbers: the replies of one day. */
export const DAILY = { all: 2000, picked: 50, passed: 45 };
/** Say numbers: 1,000 users read a reply, and 10 click. */
export const CLICKERS = { users: 1000, clicks: 10 };
/** Say numbers: a random sample, and complaints that all fail. */
export const TWO_PILES = { passed: 90, random: 100, complaints: 20 };
export const MIXED = Math.round((100 * TWO_PILES.passed) / (TWO_PILES.random + TWO_PILES.complaints));
/** Say numbers: two apps with the same replies, and other buttons. `up` and `down` are clicks of 100 users. */
export const APPS = { good: 900, bad: 100, a: { up: 1, down: 10 }, b: { up: 5, down: 2 } };
function clicks({ up, down }: { up: number; down: number }) {
  const ups = (APPS.good * up) / 100, downs = (APPS.bad * down) / 100;
  return { ups, downs, share: Math.round((100 * ups) / (ups + downs)) };
}

export const CLICKS = { a: clicks(APPS.a), b: clicks(APPS.b) };

/** Out of 100 replies on a normal week, what the judge passes. */
export const JUDGED = { good: 100 * NORMAL * JUDGE.tpr, bad: 100 * (1 - NORMAL) * (1 - JUDGE.tnr) };

/** What two sources report. docs/SOURCES.md has their words. */
export const PUBLISHED = { march: 84, june: 51, affected: 16 };
