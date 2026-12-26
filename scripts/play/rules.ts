/** The parts of the player that need no browser: what to play, and what counts as a fault. */

export interface Size { name: string; width: number; height: number; theme: "light" | "dark" }
export interface Args { names: string[]; paths: string[]; sizes: Size[]; timing: boolean }

export const DEFAULT_SIZES = "1440x790-light,375x667-dark";
export const USAGE = `npm run play -- [lesson ...] [/path ...] [--sizes=${DEFAULT_SIZES}] [--timing]`;

/** An answer on a phone may scroll this far, when only the button "Look at the picture again" is below the edge. */
export const ANSWER_SCROLL_ALLOWED = 60;

function readSize(name: string): Size {
  const m = /^(\d{3,4})x(\d{3,4})-(light|dark)$/.exec(name);
  if (!m) throw new Error(`"${name}" is not a size. Write it as 1440x790-light or 375x760-dark.`);
  return { name, width: Number(m[1]), height: Number(m[2]), theme: m[3] as Size["theme"] };
}

export function readArgs(argv: string[], lessons: string[]): Args {
  const names: string[] = [], paths: string[] = [];
  let sizes = DEFAULT_SIZES, timing = false;
  for (const arg of argv) {
    if (arg === "--timing") timing = true;
    else if (arg.startsWith("--sizes=")) sizes = arg.slice("--sizes=".length);
    else if (arg.startsWith("/")) paths.push(arg);
    else if (lessons.includes(arg)) names.push(arg);
    else throw new Error(`"${arg}" is not a lesson, a path or an option.\n${USAGE}\nLessons: ${lessons.join(" ")}`);
  }
  return { names: names.length || paths.length ? names : lessons, paths, sizes: sizes.split(",").map(readSize), timing };
}

/** The timing check uses this size. */
export const desktopOf = (sizes: Size[]) => sizes.find((s) => s.width >= 900) ?? sizes[0]!;

/** A wrong answer has the longest text, so the first phone gets it, and the first desktop does not. The next size of each kind does the opposite. */
export function playsWrong(size: Size, sizes: Size[]) {
  const phone = size.width < 900, place = sizes.filter((s) => s.width < 900 === phone).indexOf(size);
  return phone === (place % 2 === 0);
}

export type ScreenKind = "start" | "thought" | "question" | "answer" | "rest" | "build" | "done" | "page";
/** A box that scrolls down. `onlyButton` is true when all that is below its edge is the button to see the picture again. */
export interface Box { name: string; over: number; onlyButton: boolean }
/** `shortened` is text that ends with "…" by design. */
export interface Measure { sideways: string[]; boxes: Box[]; cut: string[]; shortened: string[] }

const MAY_SCROLL: ScreenKind[] = ["build", "done", "page"];

export function judge({ sideways, boxes, cut, shortened }: Measure, kind: ScreenKind, width: number) {
  const faults = [...sideways.map((s) => `sideways scroll: ${s}`), ...cut.map((t) => `text is cut off: "${t}"`)];
  const notes = shortened.map((t) => `text is shortened with "…": "${t}"`);
  if (!MAY_SCROLL.includes(kind)) {
    for (const b of boxes) {
      const small = kind === "answer" && width < 600 && b.onlyButton && b.over <= ANSWER_SCROLL_ALLOWED;
      (small ? notes : faults).push(`${b.name} scrolls by ${b.over} px`);
    }
  }
  return { faults, notes };
}

/** A number that the site marks as wrong, and still accepts in its field. */
export const wrongNumber = (value: number, tolerance: number) => (value - tolerance - 1 >= 0 ? value - tolerance - 1 : value + tolerance + 1);
