/** Longer than a double click, and shorter than it takes to read a result. */
export const MOMENT = 600;
let since = -MOMENT;

/** Call this when a result appears. It brings the result into view, together with its question where both fit, and then the right answer. A long result can name its `data-head`, and then no more than that comes into view. */
export function showResult() {
  since = performance.now();
  const result = document.querySelector("[aria-live] [data-result]");
  // jsdom has no scrollIntoView.
  for (const el of [result?.closest("section")?.querySelector("h2"), result?.querySelector("[data-head]") ?? result, result?.closest("[aria-live]")?.querySelector("[data-answer]")]) el?.scrollIntoView?.({ block: "nearest" });
}

/**
 * False for input that began before the reader could see the result: the same key press, a held key, a quick second
 * press, or the second half of a double click. Whatever leaves a result asks this first.
 */
export const seen = () => performance.now() - since >= MOMENT;

// The browser turns every repeat of a held Enter into a click on the focused button, so a held key keeps the result.
if (typeof window !== "undefined") window.addEventListener("keydown", (e) => { if (e.repeat) since = performance.now(); }, true);
