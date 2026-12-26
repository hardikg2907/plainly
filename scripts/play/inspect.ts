import type { Measure } from "./rules.ts";

/** Runs inside the page, so it can use nothing from outside of itself. */
export function inspect(): Measure {
  const sideways: string[] = [], boxes: Measure["boxes"] = [], cut = new Set<string>(), shortened = new Set<string>();
  const nameOf = (e: Element) => (e.getAttribute("class") ?? "").split(" ")[0] || e.tagName.toLowerCase();

  const page = document.documentElement.scrollWidth - innerWidth;
  if (page > 0) sideways.push(`the page, by ${page} px`);
  for (const e of document.querySelectorAll(".lesson-text, .lesson-picture, .lesson-page, .lesson-sides, [role=dialog]")) {
    const over = e.scrollWidth - e.clientWidth;
    if (over > 1) sideways.push(`${nameOf(e)}, by ${over} px`);
  }

  for (const e of document.querySelectorAll("*")) {
    const over = e.scrollHeight - e.clientHeight;
    if (over <= 1 || e.clientHeight <= 80 || !/auto|scroll/.test(getComputedStyle(e).overflowY)) continue;
    const top = e.getBoundingClientRect().top - e.scrollTop;
    const button = [...e.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Look at the picture again");
    const onlyButton = !!button && [...e.querySelectorAll("p, h2, h3, li, button, svg")].every((x) =>
      button.contains(x) || !x.checkVisibility() || !!x.closest(".sr-only") || x.getBoundingClientRect().bottom - top <= e.clientHeight + 1);
    boxes.push({ name: nameOf(e), over, onlyButton });
  }

  // Text for screen readers only is clipped away, at some widths only, so the class name does not tell it.
  const unseen = (e: Element | null): boolean => !!e && (getComputedStyle(e).clipPath === "inset(50%)" || unseen(e.parentElement));
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent!.trim(), parent = node.parentElement!;
    if (!text || parent.closest("noscript, script, style") || !parent.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || unseen(parent)) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width <= 1) continue;
      let x = true, y = true;
      for (let a: Element | null = parent; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a), box = a.getBoundingClientRect();
        const ellipsis = s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none";
        if (ellipsis && (a.scrollWidth > a.clientWidth + 1 || a.scrollHeight > a.clientHeight + 1)) { shortened.add(text.slice(0, 80)); break; }
        // A box that scrolls shows all of its text in time. A box that hides does not.
        if (x && /hidden|clip/.test(s.overflowX) && (r.right > box.right + 1 || r.left < box.left - 1)) cut.add(text.slice(0, 80));
        // The line box of a letter is higher than the letter, by more when the letter is large.
        const air = Math.max(3, r.height / 5);
        if (y && /hidden|clip/.test(s.overflowY) && (r.bottom > box.bottom + air || r.top < box.top - air)) cut.add(text.slice(0, 80));
        if (/auto|scroll/.test(s.overflowX)) x = false;
        if (/auto|scroll/.test(s.overflowY)) y = false;
      }
      // Text that is fully off the screen is put away on purpose, such as a link that shows only with the keyboard.
      if (x && !shortened.has(text.slice(0, 80)) && ((r.right > innerWidth + 1 && r.left < innerWidth) || (r.left < -1 && r.right > 0))) cut.add(text.slice(0, 80));
    }
  }
  return { sideways, boxes, cut: [...cut], shortened: [...shortened] };
}

/** True when nothing on the page moves any more. */
export const isStill = () => !document.querySelector("[data-rewind], [data-early]") &&
  document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().iterations === Infinity);

/** Runs inside the page from before a press. Counts the frames where the new words show and the picture still moves. */
export const framesWithBoth = () => new Promise<number>((done) => {
  const start = performance.now();
  let both = 0, calm = 0;
  const frame = () => {
    const t = performance.now() - start;
    const say = document.querySelector("[data-say]"), picture = document.querySelector("[data-moves]");
    const moving = document.getAnimations().some((a) => {
      const target = (a.effect as KeyframeEffect | null)?.target ?? null;
      return a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity && !!picture?.contains(target) && !say?.contains(target);
    });
    const words = !!say && !say.hasAttribute("data-waits") && Number(getComputedStyle(say).opacity) > 0.05;
    // The old words are still there in the first frames after the press.
    if (moving && words && t > 60) both++;
    calm = words && !moving ? calm + 1 : 0;
    if ((calm > 20 && t > 600) || t > 4000) done(both);
    else requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});
