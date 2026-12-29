/** What the lesson on live monitoring and its pictures read from the simulation, the published numbers and the say values. */
import judged from "../../data/judge.json";
import data from "../../data/live.json";

export const { normal: NORMAL, fell: FELL, less: LESS, window: WINDOW, errors: ERRORS, span: SPAN, tries: TRIES, sizes: SIZES, naive: NAIVE, rules: RULES, week: WEEK, small: SMALL_FALL, day: DAY, both: BOTH, choose: CHOOSE, moving: MOVING, judge: JUDGE, group: GROUP, cases: CASES, series: SERIES } = data;

const error = (share: number, graded: number) => Math.sqrt((share * (1 - share)) / graded);
/** The line under which the rule sends an alert, for `graded` replies. */
const lineFor = (graded: number) => NORMAL - ERRORS * error(NORMAL, graded);

export const RULE_NAMES = [`Under ${Math.round(1000 * NAIVE.line) / 10}% on one day`, `One day, ${ERRORS} standard errors`, `${WINDOW} days, ${ERRORS} standard errors`, `${WINDOW} days, 2 standard errors`];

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

/** What our small judge, with only the page, caught in our test of the replies that AI agents graded as bad. */
export const JUDGE_TEST = { caught: judged.judges.qwen.page.bad, bad: judged.bad };

/** What two sources report. docs/SOURCES.md has their words. */
export const PUBLISHED = { march: 84, june: 51, affected: 16, older: { march: 49.6, june: 76.2 } };

/** Say numbers: the shares of 60 quiet days with 100 graded replies each, as often as luck gives each share, in a mixed order. */
function quietDays(days: number, graded: number) {
  let chance = (1 - NORMAL) ** graded, sum = chance, passed = 0;
  const sorted = Array.from({ length: days }, (_, i) => {
    while (sum < (i + 0.5) / days) {
      chance *= ((graded - passed) / (passed + 1)) * (NORMAL / (1 - NORMAL));
      passed++;
      sum += chance;
    }
    return (100 * passed) / graded;
  });
  const mixed = sorted.map((_, i) => sorted[(i * 37 + 11) % days]!);
  // The words name a day with 87 passes, and the next one with 93.
  HAND.busy.forEach((share, i) => {
    const at = mixed.indexOf(share, i);
    [mixed[i], mixed[at]] = [mixed[at]!, mixed[i]!];
  });
  return mixed;
}
export const QUIET = quietDays(60, HAND.graded);
/** The share of the last 7 of those days, for each day. */
export const WEEKLY = QUIET.map((_, i) => Array.from({ length: WINDOW }, (_, j) => QUIET[(i - j + QUIET.length) % QUIET.length]!).reduce((a, b) => a + b, 0) / WINDOW);

/** Say numbers: days on which the true quality moves, so that high and low days come in runs. */
export const RUNS = [91, 92, 94, 93, 94, 95, 92, 91, 88, 86, 85, 87, 86, 84, 87, 89, 91, 93, 94, 95, 92, 89, 85, 82, 79, 83, 88, 91, 93, 92];
/** Say numbers: days after a small fall, where one day ends under the line. */
export const UNLUCKY = [87, 85, 88, 84, 86, 89, 85, 87, 83, 86, 88, 85, 87, 80];
/** Say numbers: a true quality that moves a little and stays high or low for some days. */
export const MOVES = [90, 91, 92, 93, 92, 91, 90, 88, 86, 85, 85, 87, 89, 91, 92, 93, 92, 91, 90];
/** Say numbers: the shares of the days before today, with 50 graded replies each. */
export const EARLIER = [88, 92, 90, 86, 94, 90, 92];
/** Say numbers: replies that say “I don’t know”, hour by hour. */
export const HOURS = [2, 1, 3, 2, 2, 1, 2, 18, 3, 2, 1, 2];
/** Say numbers: the shares that a judge reports on quiet days. */
export const JUDGE_QUIET = [89, 87, 90, 88, 88, 89, 86, 90, 89, 88];
/** Say numbers: two months. The share of hard questions grows, and each kind passes as before. */
export const MONTHS = { easy: 95, hard: 70, hardShare: [20, 40] };

/** Where the lines of the pictures stand, as shares in percent. */
const at = (share: number, graded: number, errors = ERRORS) => 100 * (share - errors * error(share, graded));
export const LINES = {
  day: at(NORMAL, HAND.graded), week: at(NORMAL, HAND.week), lower: at(NORMAL, HAND.week, MOVING.lowerErrors), one: at(NORMAL, SIZES[0]!),
  few: at(NORMAL, 5 * WINDOW), small: at(NORMAL, CHOOSE[0]!.graded * WINDOW), smaller: at(NORMAL, CHOOSE[1]!.graded * WINDOW),
  week20: at(NORMAL, SIZES[0]! * WINDOW), judged: at(JUDGE.seen, SIZES[1]! * WINDOW), goal: at(NORMAL, SIZES[1]! * WINDOW), group: at(NORMAL, GROUP.own * WINDOW),
};
