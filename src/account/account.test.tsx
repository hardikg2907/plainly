// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { metaOf, PATHS, sitemap } from "../../scripts/agents";
import { Notices } from "@/components/notices";
import { useDraft } from "@/drills/draft";
import { Saved } from "@/lesson/what-you-have";
import { dismiss } from "@/lib/notice";
import * as store from "@/lib/store";
import { SavedData } from "@/progress/saved-data";
import type { Arrival } from "./actions";
import ArrivalPage from "./arrival";
import { BoxNotes } from "./box-notes";
import { empty } from "./progress-data";
import { changed, say } from "./state";

vi.mock("@/lib/login", () => ({ LOGIN: true }));
const actions = vi.hoisted(() => ({ signIn: vi.fn(), arrive: vi.fn(), flush: vi.fn(), signOut: vi.fn(), signOutEverywhere: vi.fn(), deleteAccount: vi.fn(), cancelSignIn: vi.fn() }));
vi.mock("./actions", () => actions);

function signedIn(kind: Parameters<typeof say>[0] = "saved") {
  localStorage.setItem("plainly.account", JSON.stringify({ tag: "t", email: "reader@example.com", version: 1, synced: 0, base: {}, clock: 0, undone: [] }));
  say(kind);
  changed();
}
const leaves = () => { localStorage.removeItem("plainly.account"); changed(); };
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));
const dialog = () => screen.getByRole("dialog");

beforeEach(() => {
  vi.stubGlobal("scrollTo", () => {});
  localStorage.clear();
  history.replaceState(null, "", "/progress");
  store.replaceAll(store.empty());
  for (const f of Object.values(actions)) f.mockReset().mockResolvedValue(undefined);
  actions.flush.mockResolvedValue(true);
  actions.signOut.mockImplementation(async (copy: boolean) => { leaves(); return !copy; });
  actions.deleteAccount.mockImplementation(async () => leaves());
});
afterEach(() => { cleanup(); dismiss(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("saved progress", () => {
  const open = () => render(<><SavedData /><Notices /></>);

  it("offers to sign in, and says what is saved", async () => {
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign in with Google" }));
    expect(actions.signIn).toHaveBeenCalledWith("/progress");
    expect(screen.getByRole("link", { name: "Privacy" }).getAttribute("href")).toBe("/privacy");
    expect(screen.queryByRole("button", { name: "Delete my account" })).toBeNull();
  });
  it("says why the sign-in did not start", async () => {
    actions.signIn.mockRejectedValue(new Error("You are offline. Nothing changed."));
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign in with Google" }));
    expect((await screen.findByRole("alert")).textContent).toBe("You are offline. Nothing changed.");
  });
  it("signs out, and can keep a copy", async () => {
    signedIn();
    open();
    expect(await screen.findByText("Signed in as reader@example.com. Everything is saved in your account.")).toBeTruthy();
    await press("Sign out");
    expect(document.activeElement).toBe(within(dialog()).getByRole("button", { name: "Stay signed in" }));
    await press("Keep a copy in this browser");
    expect(actions.signOut).toHaveBeenCalledWith(true);
    expect(await screen.findByRole("button", { name: "Sign in with Google" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Saved progress" }));
  });
  it("does not delete work that is not sent without a second yes", async () => {
    signedIn("offline");
    actions.flush.mockResolvedValue(false);
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText("Some of your work is not in your account yet. If you sign out now, it is lost.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save it as a file" })).toBeTruthy();
    await press("Try again");
    expect(actions.signOut).not.toHaveBeenCalled();
    await press("Sign out and delete it");
    expect(actions.signOut).toHaveBeenCalledWith(false, true);
    expect(await screen.findByText("You are signed out.")).toBeTruthy();
  });
  const STAYED = "Some of your work was not in your account yet, so your progress is still in this browser.";
  it("says when the progress stayed after a sign-out", async () => {
    signedIn();
    actions.signOut.mockImplementation(async () => { leaves(); return false; });
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText(`You are signed out. ${STAYED}`)).toBeTruthy();
  });
  it.each([[true, "You are signed out on all devices."], [false, `You are signed out on all devices. ${STAYED}`]])("says after a sign-out on all devices if the progress is gone: %s", async (gone, text) => {
    signedIn();
    actions.signOutEverywhere.mockImplementation(async () => { leaves(); return gone; });
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out on all devices" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Sign out on all devices" }));
    expect(await screen.findByText(text)).toBeTruthy();
  });
  it("closes the question when the account was deleted meanwhile", async () => {
    signedIn();
    actions.flush.mockImplementation(async () => { leaves(); return false; });
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(actions.signOut).not.toHaveBeenCalled();
  });
  it("offers a file before a sign-out after the session ended", async () => {
    signedIn();
    localStorage.setItem("plainly.account", JSON.stringify({ tag: "t", email: "reader@example.com", ended: 1 }));
    changed();
    actions.flush.mockResolvedValue(false);
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Sign out" }));
    expect(await screen.findByText(/^Some of your work is perhaps not in your account\./)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save it as a file" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    await press("Cancel");
    expect(actions.signOut).not.toHaveBeenCalled();
  });
  it("says when signing out did not work", async () => {
    signedIn();
    actions.signOut.mockRejectedValue(new Error("Your account can’t be reached now. Nothing changed. Try again."));
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out" }));
    await userEvent.click(within(dialog()).getByRole("button", { name: "Sign out" }));
    expect((await within(dialog()).findByRole("alert")).textContent).toMatch("Nothing changed");
  });
  it("shows the reason that a delete gives, and its own words without one", async () => {
    signedIn();
    const why = "You are signed out, so nothing was deleted now. Sign in again to delete your account.";
    actions.deleteAccount.mockRejectedValueOnce(new Error(why)).mockRejectedValueOnce(new Error());
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Delete my account" }));
    const again = () => userEvent.click(within(dialog()).getByRole("button", { name: "Delete my account" }));
    await again();
    expect((await within(dialog()).findByRole("alert")).textContent).toBe(why);
    await again();
    expect((await within(dialog()).findByRole("alert")).textContent).toBe("Your account can’t be reached now. Nothing changed. Try again.");
  });
  it("asks before it signs out all devices", async () => {
    signedIn();
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Sign out on all devices" }));
    expect(actions.signOutEverywhere).not.toHaveBeenCalled();
    await userEvent.click(within(dialog()).getByRole("button", { name: "Sign out on all devices" }));
    expect(actions.signOutEverywhere).toHaveBeenCalled();
  });
  it.each([true, false])("deletes the account, and keeps the progress here: %s", async (keep) => {
    signedIn();
    open();
    await userEvent.click(await screen.findByRole("button", { name: "Delete my account" }));
    const box = within(dialog()).getByRole("checkbox", { name: "Keep my progress in this browser" });
    expect(box.getAttribute("aria-checked")).toBe("true");
    if (!keep) await userEvent.click(box);
    await userEvent.click(within(dialog()).getByRole("button", { name: "Delete my account" }));
    expect(actions.deleteAccount).toHaveBeenCalledWith(keep);
  });
  it("asks for a new sign-in after the session ended", async () => {
    signedIn();
    localStorage.setItem("plainly.account", JSON.stringify({ tag: "t", email: "reader@example.com", ended: 1 }));
    changed();
    open();
    expect(await screen.findByRole("button", { name: "Sign in with Google" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Delete my account" })).toBeNull();
  });
  it.each([false, true])("says that a sign-in is not finished, and can end it (old session here: %s)", async (old) => {
    if (old) {
      localStorage.setItem("plainly.account", JSON.stringify({ tag: "t", email: "reader@example.com", ended: 1 }));
      changed();
    }
    localStorage.setItem("plainly.arriving", "1");
    actions.cancelSignIn.mockImplementation(async () => { localStorage.removeItem("plainly.arriving"); changed(); });
    store.replaceAll({ ...store.empty(), activeDays: ["2026-12-29"] });
    open();
    expect(await screen.findByText("A sign-in in this browser is not finished.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Finish signing in" }).getAttribute("href")).toBe("/signed-in?to=/progress");
    expect(screen.queryByRole("button", { name: "Sign in with Google" })).toBeNull();
    await press("Sign out");
    expect(actions.cancelSignIn).toHaveBeenCalled();
    expect(actions.signOut).not.toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: "Sign in with Google" })).toBeTruthy();
    expect(store.get().activeDays).toEqual(["2026-12-29"]);
  });
  it("holds the sending back while Start over can be undone", async () => {
    signedIn();
    store.replaceAll({ ...store.empty(), activeDays: ["2026-12-29"] });
    open();
    await press("Start over");
    expect(dialog().textContent).toContain("from this browser, your account and your other devices.");
    localStorage.setItem("plainly.draft.a-drill", "my notes");
    const before = Date.now();
    await press("Delete and start over");
    await screen.findByRole("button", { name: "Undo" });
    expect(Number(localStorage.getItem("plainly.held"))).toBeGreaterThan(before + 10_000);
    expect(store.get().activeDays).toEqual([]);
    expect(localStorage.getItem("plainly.draft.a-drill")).toBeNull();
    await press("Undo");
    expect(localStorage.getItem("plainly.draft.a-drill")).toBe("my notes");
    expect(store.get().activeDays).toEqual(["2026-12-29"]);
    expect(JSON.parse(localStorage.getItem("plainly.clear")!)).toMatchObject({ undone: true });
  });
});

it("says before an import without an account that some texts need one", async () => {
  const file = new File([JSON.stringify({ v: 1, texts: { "work.a-drill": "mine", "kept.work.a-drill.1": "theirs" } })], "p.json"), words = /sign in before you import it/;
  const { unmount } = render(<SavedData />);
  await userEvent.upload(screen.getByLabelText("Progress file"), file);
  expect((await screen.findByRole("dialog")).textContent).toMatch(words);
  unmount();
  signedIn();
  render(<SavedData />);
  await userEvent.upload(screen.getByLabelText("Progress file"), file);
  expect((await screen.findByRole("dialog")).textContent).not.toMatch(words);
});

describe("after Google", () => {
  const at = (search: string, found?: Arrival) => {
    history.replaceState(null, "", `/signed-in${search}`);
    if (found) actions.arrive.mockResolvedValue(found);
    render(<><ArrivalPage /><Notices /></>);
  };
  const title = (name: string) => screen.findByRole("heading", { level: 1, name });

  it("leads back to the page of the button", async () => {
    at("?to=/practice", { kind: "done", moved: true });
    expect(await screen.findByText("Your progress is saved to your account.")).toBeTruthy();
    expect(location.pathname).toBe("/practice");
  });
  it("leads to the course for an address that is not ours", async () => {
    at("?to=//elsewhere.example", { kind: "done", moved: false });
    expect(await screen.findByText("You are signed in.")).toBeTruthy();
    expect(location.pathname).toBe("/course");
  });
  it("asks when both have progress, and stays when the answer fails", async () => {
    const add = vi.fn().mockRejectedValueOnce(new Error("Try again.")).mockResolvedValue(undefined), useAccount = vi.fn();
    at("?to=/course", { kind: "ask", here: { lessons: 1, answers: 2, days: 3 }, there: { lessons: 4, answers: 5, days: 6 }, add, useAccount });
    const asked = await title("Add the progress in this browser?");
    await waitFor(() => expect(document.activeElement).toBe(asked));
    expect(screen.getByRole("row", { name: "Lessons finished 1 4" })).toBeTruthy();
    await press("Add it to my account");
    expect((await screen.findByRole("alert")).textContent).toBe("Try again.");
    await press("Add it to my account");
    expect(await screen.findByText("Your progress is saved to your account.")).toBeTruthy();
    expect(useAccount).not.toHaveBeenCalled();
  });
  it.each(["ask", "other"] as const)("can be cancelled at the question: %s", async (kind) => {
    const add = vi.fn(), useAccount = vi.fn(), counts = { lessons: 1, answers: 1, days: 1 };
    at("?to=/course", kind === "ask" ? { kind, here: counts, there: counts, add, useAccount } : { kind, unsent: false, useAccount });
    await userEvent.click(await screen.findByRole("button", { name: "Cancel and sign out" }));
    expect(actions.cancelSignIn).toHaveBeenCalled();
    expect(await screen.findByText("You are signed out. Nothing in this browser changed.")).toBeTruthy();
    expect(location.pathname).toBe("/course");
    expect([add.mock.calls.length, useAccount.mock.calls.length]).toEqual([0, 0]);
  });
  it("offers a file before it replaces another person's unsent progress", async () => {
    const useAccount = vi.fn().mockResolvedValue(undefined);
    at("?to=/course", { kind: "other", unsent: true, useAccount });
    await title("This browser has the progress of another account");
    expect(screen.getByRole("button", { name: "Save it as a file" })).toBeTruthy();
    expect(useAccount).not.toHaveBeenCalled();
    await press("Use my account");
    expect(useAccount).toHaveBeenCalled();
  });
  it("puts the notes and the code of the reader into the file too", async () => {
    const record = await import("./record");
    localStorage.setItem("plainly.draft.a-drill", "my notes");
    localStorage.setItem("plainly.draft.one.b.done", JSON.stringify(["start", "my code"]));
    record.follow();
    record.put({ ...record.view(), kept: { "work.a-drill": [{ text: "older notes", at: 5 }] } });
    let file: Blob | undefined;
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: (x: Blob) => { file = x; return "blob:x"; }, revokeObjectURL: () => {} }));
    at("?to=/course", { kind: "other", unsent: true, useAccount: vi.fn() });
    await title("This browser has the progress of another account");
    await press("Save it as a file");
    await waitFor(() => expect(file).toBeDefined());
    const saved = JSON.parse(await new Promise<string>((done) => { const reader = new FileReader(); reader.onload = () => done(reader.result as string); reader.readAsText(file!); })) as { texts: unknown };
    expect(saved.texts).toEqual({ "work.a-drill": "my notes", "work.one.b.done": ["start", "my code"], "kept.work.a-drill.1": "older notes" });
    expect(store.clean(saved)).toEqual(store.get());
    // The same file comes in again.
    const { readBackup } = await import("@/progress/backup"), read = await readBackup(new File([JSON.stringify(saved)], "p.json"));
    expect(read).toEqual({ ok: true, data: store.get(), texts: new Map([["a-drill", "my notes"], ["one.b.done", '["start","my code"]']]), kept: { "work.a-drill": [{ text: "older notes", at: 1 }] } });
    record.unfollow();
  });
  it.each([["?error=access_denied&to=/course", "You are not signed in. Nothing changed."], ["?error=server_error", "The sign-in did not work. Nothing changed. Try again."]])("reads %s", async (search, name) => {
    at(search);
    expect(await title(name)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeTruthy();
    expect(actions.arrive).not.toHaveBeenCalled();
  });
  it("is right when someone opens the address by hand", async () => {
    at("", { kind: "failed" });
    expect(await title("You are not signed in")).toBeTruthy();
  });
  it("leads on after 5 seconds, and says where to finish", async () => {
    vi.useFakeTimers();
    let answer: (a: Arrival) => void = () => {};
    actions.arrive.mockReturnValue(new Promise<Arrival>((done) => { answer = done; }));
    at("?to=/words");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Getting your progress");
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(location.pathname).toBe("/words");
    await act(async () => { answer({ kind: "other", unsent: true, useAccount: vi.fn() }); });
    expect(screen.getByText("To finish signing in, open Settings.")).toBeTruthy();
  });
});

describe("the rest", () => {
  it("says at the end of a lesson where the progress is", async () => {
    const { container } = render(<Saved />);
    expect(await screen.findByRole("button", { name: "Use it on your other devices" })).toBeTruthy();
    act(() => signedIn());
    expect(container.textContent).toBe("Saved in your account.");
    act(() => say("offline"));
    expect(container.textContent).toBe("Saved in this browser.");
  });
  it("gives back a text from another device", async () => {
    const record = await import("./record");
    localStorage.setItem("plainly.draft.a-drill", "mine");
    record.follow({ ...empty(), work: { "a-drill": { text: "mine" } }, kept: { "work.a-drill": [{ text: "theirs", at: 5 }] } });
    render(<BoxNotes name="work.a-drill" />);
    expect(await screen.findByText("You also wrote this on another device.")).toBeTruthy();
    await press("Use this text");
    expect(localStorage.getItem("plainly.draft.a-drill")).toBe("theirs");
    expect(screen.getByText("mine")).toBeTruthy();
    await press("Remove");
    expect(screen.queryByText("You also wrote this on another device.")).toBeNull();
    record.unfollow();
  });
  it("shows new code in an open box together with the answers that it begins from", async () => {
    const record = await import("./record"), id = "one.b.done";
    const start = (p: store.Progress) => `print(${p.gaps.one?.b?.right[0]?.[0] ?? ""})`;
    const gaps = (x: string) => ({ one: { b: { at: 1, typed: [[x]], right: [[x]], shown: [] } } });
    function Box() {
      const first = store.useSelect(start), [text, setText] = useDraft(id, first, true);
      return <><textarea value={text} onChange={(e) => setText(e.target.value)} /><BoxNotes name={`work.${id}`} start={first} /></>;
    }
    store.replaceAll({ ...store.empty(), gaps: gaps("1") });
    record.follow();
    const { unmount } = render(<Box />);
    const box = () => (screen.getByRole("textbox") as HTMLTextAreaElement).value, now = record.view();
    expect(box()).toBe("print(1)");
    await act(async () => {
      record.put({ ...now, gaps: gaps("2"), work: { [id]: { text: "of the other device", on: "print(2)" } }, times: { ...now.times, [`work.${id}`]: 9 }, kept: { [`work.${id}`]: [{ text: "of this one", at: 5, on: "print(1)" }] } });
      await new Promise((done) => setTimeout(done, 20));
    });
    expect(box()).toBe("of the other device");
    // The page shows no text that belongs to other code, so a kept one gets the code of now.
    expect(await screen.findByText("You wrote this code with other answers.")).toBeTruthy();
    await press("Use this text");
    expect(box()).toBe("of this one");
    expect(screen.getByText("of the other device")).toBeTruthy();
    unmount();
    // The answers changed once more, and the box shows only their code.
    store.saveGaps("one", "b", gaps("3").one.b);
    render(<Box />);
    expect(box()).toBe("print(3)");
    await press("Use this text");
    expect(box()).toBe("of the other device");
    expect(screen.getByText("of this one")).toBeTruthy();
    record.unfollow();
  });
  it("has its three pages, and none of them for search engines but the two of small print", () => {
    for (const path of ["/privacy", "/terms", "/signed-in"]) expect(PATHS).toContain(path);
    expect(metaOf("/signed-in").robots).toBe("noindex");
    const map = sitemap("https://site.example");
    expect(map).toContain("/privacy<");
    expect(map).not.toContain("signed-in");
  });
});
