// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RichText } from "./rich-text";

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
afterEach(cleanup);

const word = () => screen.getByRole("button", { name: "RAG" });
const state = () => ["aria-haspopup", "aria-expanded", "data-state"].map((a) => word().getAttribute(a));
const show = () => render(<><RichText text="Use [[rag|RAG]]." /><p>Elsewhere</p></>);

// The first case runs before the code of the panel is here, so it must stay first.
describe("a button that loads its panel on first use", () => {
  it("opens after a press that came before the code, on the same button", async () => {
    show();
    const before = word();
    expect(state()).toEqual(["dialog", "false", "closed"]);
    before.focus();
    fireEvent.click(before);
    expect(screen.queryByRole("dialog")).toBeNull();
    const panel = await screen.findByRole("dialog", { name: "RAG" });
    expect(word()).toBe(before);
    expect(state()).toEqual(["dialog", "true", "open"]);
    expect(before.getAttribute("aria-controls")).toBe(panel.id);
    await waitFor(() => expect(document.activeElement).toBe(panel));
  });

  it("closes with Escape and gives the focus back", async () => {
    const user = userEvent.setup();
    show();
    await user.click(word());
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(word()));
    expect(state()).toEqual(["dialog", "false", "closed"]);
    expect(word().hasAttribute("aria-controls")).toBe(false);
  });

  it("closes with a second press on the button", async () => {
    const user = userEvent.setup();
    show();
    await user.click(word());
    await screen.findByRole("dialog");
    await user.click(word());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes with a press outside", async () => {
    const user = userEvent.setup();
    show();
    await user.click(word());
    await screen.findByRole("dialog");
    await user.click(screen.getByText("Elsewhere"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).not.toBe(word());
  });

  it("shows that something went wrong when the code can't load", async () => {
    vi.resetModules();
    vi.doMock("./popover-panel", () => { throw new Error("no code"); });
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const [{ RichText: Fresh }, { ErrorBoundary: Boundary }] = await Promise.all([import("./rich-text"), import("@/components/error-boundary")]);
    render(<Boundary><Fresh text="Use [[rag|RAG]]." /></Boundary>);
    fireEvent.click(word());
    expect(await screen.findByRole("alert")).toBeTruthy();
    quiet.mockRestore();
    vi.doUnmock("./popover-panel");
  });
});
