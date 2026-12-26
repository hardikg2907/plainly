// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { Scene } from "./load";
import { loadAll } from "./load-all";

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
beforeAll(loadAll);

describe("the picture of each thought", () => {
  it.each(LESSONS.map((l) => [l.id, l] as const))("draws something in %s", (_, lesson) => {
    for (const s of lesson.steps) if (s.kind === "show") for (const { panel, say } of s.beats) if (panel?.p === "scene") {
      const { container } = render(<Scene id={panel.id} at={panel.at} />);
      expect(container.childElementCount, `${panel.id} ${panel.at}: ${say}`).toBeGreaterThan(0);
      cleanup();
    }
  });
});
