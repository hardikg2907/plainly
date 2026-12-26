// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { lesson as embed } from "@/content/lessons/embed";
import * as store from "@/lib/store";
import { loadAll } from "./load-all";
import { Player } from "./player";

const play = vi.hoisted(() => ({ sound: vi.fn(), answered: vi.fn() }));
vi.mock("@/sound/play", async (real) => ({ ...(await real<typeof import("@/sound/play")>()), ...play }));

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
window.scrollTo = () => {};
beforeAll(loadAll);
beforeEach(() => { store.replaceAll(store.empty()); vi.clearAllMocks(); });
afterEach(() => { cleanup(); Reflect.deleteProperty(Element.prototype, "getAnimations"); });

it("plays “next” at the press that goes on, and not when a press only ends the movement or when the words come", async () => {
  const user = userEvent.setup();
  const first = embed.steps[0]!;
  store.saveStep(embed.id, first.id);
  render(<Player lesson={embed} />);
  const count = () => play.sound.mock.calls.length;
  await user.keyboard("{Enter}");
  expect(play.sound.mock.calls).toEqual([["next"]]);

  let end = () => {};
  const move = { playState: "running", finished: new Promise<void>((ok) => { end = ok; }), finish: () => { move.playState = "finished"; end(); } };
  const waits = () => document.querySelector("[data-say]")!.hasAttribute("data-waits");
  // The picture moves only while the new words wait for it.
  Element.prototype.getAnimations = () => (waits() ? [move] : []) as unknown as Animation[];
  await user.keyboard("{Enter}");
  expect([count(), waits()]).toEqual([2, true]);
  const said = document.querySelector("[data-say]")!.textContent;
  await user.keyboard("{Enter}");
  await act(async () => { await new Promise((ok) => setTimeout(ok, 50)); });
  expect([count(), waits(), document.querySelector("[data-say]")!.textContent]).toEqual([2, false, said]);
  await user.keyboard("{Enter}");
  expect(count()).toBe(3);
  await user.click(screen.getByRole("button", { name: "Back" }));
  expect(count()).toBe(3);
});
