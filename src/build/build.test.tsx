// @vitest-environment jsdom
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PROJECTS } from "@/content/projects";
import { data } from "@/lib/search";
import { empty, get, replaceAll } from "@/lib/store";
import Practice from "@/views/practice";
import Project from "@/views/project";
import { PACKS } from "./pack";
import { readExample } from "./read-example";

beforeAll(() => { vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} }); });
beforeEach(() => replaceAll(empty()));
afterEach(cleanup);

describe("checklist", () => {
  it("saves each tick, and shows the done state only when every item is ticked", async () => {
    const user = userEvent.setup();
    render(<Project id="help-centre" />);
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(PROJECTS[0]!.must.length);
    for (const box of boxes) {
      expect(screen.queryByText("You built it.")).toBeNull();
      await user.click(box);
    }
    expect(screen.getByText("You built it.")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem("plainly.v1")!).projects["help-centre"]).toEqual([0, 1, 2, 3, 4]);
    await user.click(boxes[1]!);
    expect(screen.queryByText("You built it.")).toBeNull();
    expect(get().projects["help-centre"]).toEqual([0, 2, 3, 4]);
  });
  it("does not count saved items that do not exist", () => {
    replaceAll({ ...empty(), projects: { "help-centre": [0, 50, 51, 52, 53] } });
    render(<Practice />);
    expect(screen.getByText("1 of 5 done")).toBeTruthy();
  });
});

it("an unknown project shows a link back", () => {
  render(<Project id="nope" />);
  expect(document.querySelector('a[href="/practice"]')).toBeTruthy();
});

it("reads every example as the thing that it becomes", () => {
  expect(PROJECTS.map((p) => readExample(p.example).kind)).toEqual(["terminal", "report", "list", "terminal", "terminal", "terminal"]);
  const report = readExample(PROJECTS[1]!.example);
  if (report.kind !== "report") throw new Error("not a report");
  for (const row of report.rows) expect(row).toHaveLength(report.head.length);
});

it("every download exists", () => {
  for (const pack of Object.values(PACKS)) expect(existsSync(`public${pack!.url}`)).toBe(true);
});

it("the text of the small model has each part that the page names", () => {
  const parts = PACKS["tiny-lm"]!.files.flatMap((f) => f.name.split(", "));
  expect(parts.sort()).toEqual(Object.keys(JSON.parse(readFileSync("public/data/tiny_text.json", "utf8"))).sort());
});

it("the pack holds what the page says", () => {
  expect(readdirSync("public/takehome/help-centre")).toHaveLength(data.pages.length);
  expect(JSON.parse(readFileSync("public/takehome/questions.json", "utf8"))).toHaveLength(data.questions.length);
});
