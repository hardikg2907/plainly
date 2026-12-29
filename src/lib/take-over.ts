/**
 * Turns the written page into the app, in the frame in which the app replaced it.
 * What already stood there must not enter a second time. What was hidden until now may fade in.
 * A button that the reader pressed too early is pressed again.
 */
export function takeOver(root: HTMLElement) {
  if (root.dataset.written) {
    delete root.dataset.still;
    for (const a of root.getAnimations({ subtree: true })) {
      const target = (a.effect as KeyframeEffect | null)?.target;
      // finish() throws for a movement without an end.
      if (target && a.effect!.getComputedTiming().endTime !== Infinity && getComputedStyle(target).visibility === "visible") a.finish();
    }
  }
  delete root.dataset.written;
  const page = document.documentElement.dataset, [, nth, name] = /^(\d+) (.*)$/s.exec(page.pressed ?? "") ?? [];
  delete page.saved;
  delete page.pressed;
  // After this frame, because React is still putting the page up.
  if (nth) setTimeout(() => [...root.querySelectorAll("button")].filter((b) => (b.getAttribute("aria-label") ?? b.textContent) === name)[Number(nth)]?.click());
}
