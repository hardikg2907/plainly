/** Free space between the active part and the edge of what the reader can see. */
const ROOM = 12;

/** How far to scroll, from the start of a picture. The whole active part comes into view, and its top wins when it is too tall. */
export function scrollFor(top: number, bottom: number, room: number) {
  return Math.max(0, Math.min(Math.max(0, bottom + ROOM - room), top - ROOM));
}

/** The place of an element after its own movement. An entry starts a little away from it. */
function restOf(el: Element) {
  const { top, bottom } = el.getBoundingClientRect(), shift = new DOMMatrix(getComputedStyle(el).transform).m42;
  return { top: top - shift, bottom: bottom - shift };
}

/** The part of a picture that the words are about: everything with `data-now`, or else the whole picture. */
export function activePart(picture: Element) {
  const marked = picture.querySelectorAll("[data-now]");
  const all = [...(marked.length ? marked : picture.querySelectorAll(".look"))].map(restOf);
  return all.length ? { top: Math.min(...all.map((r) => r.top)), bottom: Math.max(...all.map((r) => r.bottom)) } : null;
}

/** What the reader can see of a picture on a phone: the space above the words that stay below it. */
export function roomOf(scroller: Element) {
  const box = scroller.getBoundingClientRect();
  const below = scroller.matches(".lesson-story") ? scroller.querySelector(".lesson-text") : null;
  return { top: box.top, bottom: box.bottom - (below?.getBoundingClientRect().height ?? 0) };
}

/** On a phone the words stay in place and the picture scrolls under them. This brings the active part into view. */
export function showActive(picture: Element, quick: boolean) {
  const column = picture.parentElement!, part = activePart(picture);
  if (!part) return;
  const words = column.querySelector(".lesson-text"), calm = quick || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = calm ? "instant" : "smooth";
  // In a low window the words stand before the picture. Next to them the picture scrolls alone, and above it they must stay in view.
  const before = words !== null && getComputedStyle(words).position === "relative", beside = before && getComputedStyle(picture).overflowY === "auto";
  if (before && !beside) return column.scrollTo({ top: 0, behavior });
  const scroller = beside ? picture : column, box = scroller.getBoundingClientRect(), room = beside ? box : roomOf(column);
  const from = beside ? box.top - scroller.scrollTop : picture.getBoundingClientRect().top, start = from - box.top + scroller.scrollTop;
  scroller.scrollTo({ top: start + scrollFor(part.top - from, part.bottom - from, room.bottom - room.top), behavior });
}
