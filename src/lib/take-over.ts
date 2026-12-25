/**
 * Turns the written page into the app, in the frame in which the app replaced it.
 * What already stood there must not enter a second time. What was hidden until now may fade in.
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
  delete document.documentElement.dataset.saved;
}
