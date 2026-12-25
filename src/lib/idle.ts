interface Connection { saveData?: boolean; effectiveType?: string }
interface Job { load: () => Promise<unknown>; needed: boolean }

/** The page is quiet when nothing has asked for a file for this long. */
const QUIET = 1000;
/** After a load that took longer than this, the line is too slow for guesses. Only some browsers tell the speed themselves. */
const SLOW = 1000;
let jobs: Job[] = [];
let running = false, held = false;
/** Stops the present wait. Null when nothing waits. */
let stop: (() => void) | null = null;

function slowLine() {
  const line = (navigator as Navigator & { connection?: Connection }).connection;
  return Boolean(line?.saveData) || (line?.effectiveType ?? "4g") !== "4g";
}

/** Runs the work when the page has loaded, `ms` have passed and the browser has nothing to do. */
function wait(ms: number, work: () => void) {
  const idle = typeof requestIdleCallback === "function";
  let timer = 0, id = 0;
  const begin = () => { timer = window.setTimeout(() => { if (idle) id = requestIdleCallback(work); else work(); }, ms); };
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
  return () => {
    removeEventListener("load", begin);
    clearTimeout(timer);
    if (idle) cancelIdleCallback(id);
  };
}

/** What is needed comes right after the page, unless the line is slow. A guess waits until the page is quiet. */
const pause = () => (jobs.some((j) => j.needed) && !slowLine() ? 0 : QUIET);
function next(ms = pause()) {
  if (running || held || stop || !jobs.length) return;
  stop = wait(ms, () => { stop = null; void run(); });
}
async function run() {
  if (slowLine()) jobs = jobs.filter((j) => j.needed);
  const job = jobs.find((j) => j.needed) ?? jobs[0];
  if (!job) return;
  jobs = jobs.filter((j) => j !== job);
  running = true;
  const from = performance.now();
  await job.load().catch(() => {});
  if (performance.now() - from > SLOW) jobs = jobs.filter((j) => j.needed);
  running = false;
  next(job.needed ? pause() : 0);
}

/**
 * Loads something that the reader may want soon, one after the other, when the page is quiet.
 * What is `needed` goes first. On a slow line, or one that saves data, nothing else loads. The returned function takes the wish back.
 */
export function whenIdle(load: () => Promise<unknown>, needed = false) {
  const job = { load, needed };
  jobs.push(job);
  if (needed) { stop?.(); stop = null; }
  next();
  return () => { jobs = jobs.filter((j) => j !== job); };
}

/** While the reader waits for a page, nothing else may start to load. */
export function holdIdle(on: boolean) {
  held = on;
  if (on) { stop?.(); stop = null; }
  else next();
}
