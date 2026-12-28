/** What the lesson on failed calls reads from the model of the server and from the test of two libraries. */
import herd from "../../data/fail.json";
import libs from "../../data/fail-libs.json";

export const APPS = herd.apps;
export const CAPACITY = herd.capacity;
export const TRIES = herd.tries;
export const { fixed: FIXED, doubled: DOUBLED, jitter: JITTER } = herd.ways;
export const SEEDS = herd.seeds;
/** The same apps, against a server that answers nothing in the first seconds. */
export const DOWN = herd.down;
/** The seconds in which at least one app calls, and the ones in which none does. */
export const DOUBLED_BUSY = herd.ways.doubled.load.flatMap((calls, second) => (calls ? [second] : []));
export const DOUBLED_IDLE = herd.ways.doubled.load.length - DOUBLED_BUSY.length;
/** What all apps that wait the same times get, however long the waits are. */
export const SHARED_SERVED = herd.shared_waits[0]!.served;
export const JITTER_BUSY = herd.ways.jitter.load.filter((calls) => calls).length;

const { anthropic, openai } = libs.libraries;
/** Both libraries did the same in each of these cases, and a test holds that. */
export const LIB_TRIES = anthropic.requests.too_fast;
export const LIB_MONEY_TRIES = anthropic.requests.money;
export const APP_TRIES = libs.app_tries;
export const LAYERED = anthropic.requests.with_a_loop_of_the_app;
/** The same loop, with the tries of the library turned off. */
export const ONE_LAYER = anthropic.requests.with_a_loop_and_no_retries;
export const LIB_MINUTES = anthropic.default_seconds_for_a_try / 60;
export const LIBRARIES = [anthropic, openai];

/** The deadline by hand: each try takes its full time, and each wait is the whole doubled wait. */
export const HAND = { deadline: 10, timeout: 2, waits: [1, 2, 4] };
/** The second at which each try ends, up to the last one that fits, and the end of the one that does not. */
export const HAND_ENDS = HAND.waits.reduce((ends, wait) => [...ends, ends.at(-1)! + wait + HAND.timeout], [HAND.timeout]);
export const HAND_FIT = HAND_ENDS.filter((end) => end <= HAND.deadline);
export const HAND_LATE = HAND_ENDS[HAND_FIT.length]!;

/** A limit in input tokens, by hand. */
export const TOKEN_LIMIT = 30_000;
export const CALL_TOKENS = 1_500;
export const REQUEST_LIMIT = 100;
