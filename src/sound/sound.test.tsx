// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { keysFor } from "@/frame/keys";
import { clean, empty, get, replaceAll } from "@/lib/store";
import { search } from "@/search/entries";
import { choose, hasChosen, isOn, ON_AT_FIRST } from "./choice";
import { SoundOffer } from "./offer";
import { answered, sound, turnSounds, watchSounds } from "./play";
import { SoundChoice } from "./switch";

const wood = vi.hoisted(() => ({ made: 0, play: vi.fn(), fire: vi.fn(), stop: vi.fn(), wake: vi.fn(), awake: vi.fn(async () => true) }));
vi.mock("./wood", () => ({ makeWood: () => { wood.made++; return wood; } }));

const hide = (hidden: boolean) => vi.spyOn(document, "hidden", "get").mockReturnValue(hidden);
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });
const lesson = (...ids: string[]) => replaceAll({ ...empty(), lessons: Object.fromEntries(ids.map((id) => [id, { step: "", done: "2026-12-24" }])) });
/** As another tab does it, and the only way back to a reader who has not chosen. */
const forget = () => { localStorage.clear(); window.dispatchEvent(new StorageEvent("storage", { key: "plainly.sounds", newValue: null })); };

beforeAll(watchSounds);
beforeEach(() => { forget(); replaceAll(empty()); vi.clearAllMocks(); hide(false); });
afterEach(cleanup);

// First, because the code of the sounds loads once.
it("is off for a new reader, and then loads nothing", async () => {
  expect([ON_AT_FIRST, isOn(), hasChosen()]).toEqual([false, false, false]);
  answered(true);
  await userEvent.click(document.body);
  await settle();
  expect([wood.made, wood.play.mock.calls.length]).toEqual([0, 0]);
});

it("plays one sound when it is turned on, remembers it, and is silent again at once", async () => {
  turnSounds(true);
  await waitFor(() => expect(wood.play).toHaveBeenCalledWith(["choose"]));
  expect([localStorage.getItem("plainly.sounds"), wood.made]).toEqual(["on", 1]);
  turnSounds(false);
  sound("next");
  await settle();
  expect([localStorage.getItem("plainly.sounds"), wood.stop.mock.calls.length, wood.play.mock.calls.length]).toEqual(["off", 1, 1]);
});

it("plays a choice and its result as one touch, and nothing in a hidden tab", async () => {
  choose(true);
  answered(true);
  answered(false);
  await settle();
  expect(wood.play.mock.calls).toEqual([[["choose", "right"]], [["choose", "notquite"]]]);
  hide(true);
  sound("next");
  await settle();
  expect(wood.play).toHaveBeenCalledTimes(2);
});

it("leaves a sound out when the speaker is not ready in time", async () => {
  choose(true);
  wood.awake.mockResolvedValueOnce(false);
  sound("next");
  await settle();
  expect(wood.play).not.toHaveBeenCalled();
});

it("changes with M, but not in a text field, a dialog, with another key or when the key is held", async () => {
  render(<><input aria-label="Answer" /><div contentEditable data-testid="code" suppressContentEditableWarning>x</div><button type="button">Here</button></>);
  const press = (at: Element, more: KeyboardEventInit = {}) => at.dispatchEvent(new KeyboardEvent("keydown", { key: "m", bubbles: true, cancelable: true, ...more }));
  const here = screen.getByText("Here");
  press(screen.getByLabelText("Answer"));
  press(screen.getByTestId("code"));
  for (const more of [{ metaKey: true }, { ctrlKey: true }, { altKey: true }, { shiftKey: true }, { repeat: true }]) press(here, more);
  expect(isOn()).toBe(false);
  press(here);
  expect(isOn()).toBe(true);
  press(here);
  expect(isOn()).toBe(false);
  render(<div role="dialog">Settings</div>);
  press(here);
  expect(isOn()).toBe(false);
});

it("has a switch in the settings, and the keys and the search know it", async () => {
  render(<SoundChoice />);
  const box = screen.getByRole("checkbox", { name: "Play quiet sounds" });
  expect(box.getAttribute("aria-checked")).toBe("false");
  const names = () => search("sound", get()).flatMap((g) => g.entries).map((e) => e.title).filter((t) => t.startsWith("Turn"));
  expect(names()).toEqual(["Turn sounds on"]);
  await userEvent.click(box);
  expect([box.getAttribute("aria-checked"), isOn()]).toEqual(["true", true]);
  expect(names()).toEqual(["Turn sounds off"]);
  expect(keysFor("/", { steps: false, wide: true }).at(-1)!.keys.map((k) => k.text)).toContain("Turn sounds on or off");
});

it("offers itself once, after the first lesson, and never to a reader who chose", async () => {
  const offer = () => { const { unmount } = render(<SoundOffer />); const there = screen.queryByRole("button", { name: "Turn sounds on" }) !== null; unmount(); return there; };
  expect(offer()).toBe(false);
  lesson("model");
  expect(offer()).toBe(true);
  lesson("model", "rag");
  expect(offer()).toBe(false);
  lesson("model");
  choose(false);
  expect(offer()).toBe(false);
  forget();
  render(<SoundOffer />);
  await userEvent.click(screen.getByRole("button", { name: "Turn sounds on" }));
  expect(screen.getByRole("status").textContent).toContain("Sounds are on");
  // The button stays, so the keyboard keeps its place.
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Turn sounds off" }));
});

it("is a setting of this computer: an export does not hold it, and an import or a new start keeps it", () => {
  choose(true);
  expect(JSON.stringify(get())).not.toContain("sound");
  const file = clean({ ...empty(), sounds: "off", "plainly.sounds": "off" })!;
  expect(Object.keys(file).sort()).toEqual(Object.keys(empty()).sort());
  replaceAll(file);
  replaceAll(empty());
  expect([isOn(), localStorage.getItem("plainly.sounds")]).toEqual([true, "on"]);
});

it("ignores other values from the storage", () => {
  choose(true);
  window.dispatchEvent(new StorageEvent("storage", { key: "plainly.sounds", newValue: "<b>loud</b>" }));
  expect([isOn(), hasChosen()]).toEqual([false, false]);
});
