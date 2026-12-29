// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { takeOver } from "./take-over";

afterEach(() => { document.body.innerHTML = ""; });

function page(attributes: string) {
  document.body.innerHTML = `<div id="root" ${attributes}><h1>Here</h1><p style="visibility: hidden">New</p><i>Turns</i></div>`;
  const root = document.getElementById("root")!;
  const move = (tag: string, endTime: number) => ({ finish: vi.fn(), effect: { target: root.querySelector(tag), getComputedTiming: () => ({ endTime }) } });
  const moves = { here: move("h1", 200), hidden: move("p", 200), endless: move("i", Infinity) };
  root.getAnimations = () => Object.values(moves) as unknown as Animation[];
  document.documentElement.dataset.saved = "";
  return { root, moves };
}

it("ends the entry of what already stood there, and lets the rest come in", () => {
  const { root, moves } = page('data-written="main" data-still');
  takeOver(root);
  expect(moves.here.finish).toHaveBeenCalledOnce();
  expect(moves.hidden.finish).not.toHaveBeenCalled();
  expect(moves.endless.finish).not.toHaveBeenCalled();
  expect({ ...root.dataset }).toEqual({});
  expect(document.documentElement.dataset.saved).toBeUndefined();
});

it("leaves every movement alone where no page was written", () => {
  const { root, moves } = page("");
  takeOver(root);
  expect(moves.here.finish).not.toHaveBeenCalled();
});

it("repeats a press that came before the app, on the same button", () => {
  vi.useFakeTimers();
  const { root } = page('data-written="main"'), pressed = vi.fn();
  root.insertAdjacentHTML("beforeend", "<button>Copy</button><button>Copy</button><button aria-label='Close'></button>");
  root.addEventListener("click", (e) => pressed([...root.querySelectorAll("button")].indexOf(e.target as HTMLButtonElement)));
  for (const [mark, times] of [["1 Copy", 1], ["0 Gone", 1], ["0 Close", 2]] as const) {
    document.documentElement.dataset.pressed = mark;
    takeOver(root);
    vi.runAllTimers();
    expect(pressed).toHaveBeenCalledTimes(times);
    expect(document.documentElement.dataset.pressed).toBeUndefined();
  }
  expect(pressed.mock.calls.flat()).toEqual([1, 2]);
  vi.useRealTimers();
});
