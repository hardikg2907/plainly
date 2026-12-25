import { notify } from "@/lib/notice";
import { choose, isOn, onChoice } from "./choice";
import type { Beat, Small, Wood } from "./wood";

/** A sound that comes later than this belongs to nothing any more, so it stays away. */
const LATE = 250;
/** The first sound after the switch may wait for its file. */
const FIRST = 3000;

let wood: Promise<Wood | null> | null = null;
/** The code of the sounds loads only for a reader who wants them. A failed load tries again at the next press. */
const load = () => (wood ??= import("./wood").then((m) => m.makeWood()).catch(() => { wood = null; return null; }));
const wanted = () => isOn() && !document.hidden;

function use(play: (w: Wood) => void, patience = LATE) {
  if (!wanted()) return;
  const until = performance.now() + patience;
  void load().then(async (w) => { if (w && (await w.awake(until)) && wanted()) play(w); });
}

/** Plays one sound, or a choice and what follows from it. Call it where the result is known. It is never the only sign. */
export const sound = (...names: Small[]) => use((w) => w.play(names));
/** The two sounds of an answer. */
export const answered = (right: boolean) => sound("choose", right ? "right" : "notquite");
/** The fire tells when each part of its story happens, so the sound follows the picture on a slow computer too. */
export const fireSound = (beat: Beat, n?: number) => use((w) => w.fire(beat, n));

export function turnSounds(on: boolean) {
  choose(on);
  if (on) use((w) => w.play(["choose"]), FIRST);
}

const BUSY = "input:not([type=radio],[type=checkbox]), textarea, select, [contenteditable]";
const DIALOG = "[role=dialog]:not([data-state=closed])";
function onKey(e: KeyboardEvent) {
  if (e.key.toLowerCase() !== "m" || e.defaultPrevented || e.repeat || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if ((e.target instanceof Element && e.target.closest(BUSY)) || document.querySelector(DIALOG)) return;
  e.preventDefault();
  turnSounds(!isOn());
  notify(isOn() ? "Sounds are on. Press M to turn them off." : "Sounds are off.");
}

/** A browser gives sound only after a press, so the first press gets everything ready. */
export function watchSounds() {
  const prepare = () => { if (isOn()) void load().then((w) => w?.wake()); };
  addEventListener("pointerdown", prepare, { capture: true, passive: true });
  addEventListener("keydown", prepare, { capture: true, passive: true });
  addEventListener("keydown", onKey);
  onChoice(() => { if (!isOn()) void wood?.then((w) => w?.stop()); });
}
