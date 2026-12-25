// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { activePart, scrollFor, showActive } from "./in-view";

const rect = (el: Element, top: number, bottom: number) => { el.getBoundingClientRect = () => ({ top, bottom, height: bottom - top }) as DOMRect; };
/** A phone: the picture is 900 pixels high, and the words cover everything below 400. */
function phone() {
  document.body.innerHTML = '<main class="lesson-sides lesson-story"><div class="lesson-picture"><aside class="look"><p id="old"></p><p id="new" data-now></p></aside></div><section class="lesson-text"></section></main>';
  const at = (s: string) => document.querySelector(s)!, main = at("main"), scrollTo = vi.fn();
  main.scrollTo = scrollTo as never;
  rect(main, 60, 660); rect(at(".lesson-picture"), 60, 960); rect(at(".look"), 60, 960); rect(at("#new"), 560, 700); rect(at(".lesson-text"), 400, 660);
  return { picture: at(".lesson-picture"), scrollTo };
}

describe("the active part of a picture", () => {
  afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ""; });
  it("does not scroll when the part is already in view", () => expect(scrollFor(20, 300, 400)).toBe(0));
  it("scrolls as little as it can", () => expect(scrollFor(500, 640, 340)).toBe(640 + 12 - 340));
  it("shows the start of a part that is too tall", () => expect(scrollFor(200, 900, 340)).toBe(188));
  it("uses the marked parts, or else the whole picture", () => {
    const { picture } = phone();
    expect(activePart(picture)).toEqual({ top: 560, bottom: 700 });
    picture.querySelector("[data-now]")!.removeAttribute("data-now");
    expect(activePart(picture)).toEqual({ top: 60, bottom: 960 });
  });
  it("brings the part above the words, and jumps there for people who want less movement", () => {
    for (const [reduce, behavior] of [[false, "smooth"], [true, "instant"]] as const) {
      vi.stubGlobal("matchMedia", () => ({ matches: reduce }));
      const { picture, scrollTo } = phone();
      showActive(picture, false);
      expect(scrollTo).toHaveBeenCalledWith({ top: 640 + 12 - 340, behavior });
    }
  });
});
