// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { lesson as hybrid } from "@/content/lessons/hybrid";
import * as scenes from "./hybrid-deep";

afterEach(cleanup);

const draw: Record<string, (p: { at: number }) => React.ReactNode> = { counted: scenes.Counted, weigh: scenes.Weigh, byhand: scenes.Byhand, typed: scenes.Typed };
const beats = hybrid.steps.flatMap((s) => (s.kind === "show" ? s.beats : []));

it("shows numbers that the words next to the picture also say", () => {
  let checked = 0;
  for (const { say, panel } of beats) {
    if (panel?.p !== "scene" || !draw[panel.id]) continue;
    const Draw = draw[panel.id]!;
    const shown = render(<Draw at={panel.at} />).container.textContent!;
    // Numbers with a decimal part are the results of calculations, so a wrong one would mislead.
    for (const n of say.replace("each plus 0.5", "").match(/\d+\.\d+/g) ?? []) { expect(shown, `${panel.id} ${panel.at}: ${say}`).toContain(n); checked++; }
    cleanup();
  }
  expect(checked).toBeGreaterThan(8);
});
