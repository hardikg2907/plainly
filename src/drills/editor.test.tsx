// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { Editor } from "./editor";
import { usePython } from "./python";

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror = null;
  dead = false;
  constructor() { FakeWorker.all.push(this); }
  postMessage() {}
  terminate() { this.dead = true; }
}
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function Held() {
  const [code, setCode] = useState("");
  return <Editor value={code} badLine={null} onRun={() => {}} onChange={setCode} />;
}

it("keeps the indentation, and lets the keyboard leave", async () => {
  render(<Held />);
  const editor = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your Python code" });
  await userEvent.type(editor, "if x:{Enter}y{Enter}z{Tab}");
  expect(editor.value).toBe("if x:\n    y\n    z    ");
  await userEvent.keyboard("{Escape}");
  await userEvent.tab();
  expect(document.activeElement).not.toBe(editor);
});

it("stops an endless loop after 5 seconds and starts Python again", async () => {
  vi.stubGlobal("Worker", FakeWorker);
  vi.useFakeTimers();
  const { result } = renderHook(() => usePython([]));
  const first = FakeWorker.all.at(-1)!;
  act(() => first.onmessage!({ data: { t: "ready" } }));
  act(() => { void result.current.run("while True: pass"); });
  await act(async () => { await vi.advanceTimersByTimeAsync(5100); });
  expect([first.dead, result.current.outcome]).toEqual([true, "slow"]);
  expect(FakeWorker.all.at(-1)).not.toBe(first);
});
