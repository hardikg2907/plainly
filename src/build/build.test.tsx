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

describe("the link to the reader's project", () => {
  const ID = "help-centre", box = () => screen.getByLabelText("Link to your project");
  it("is saved, opened in a new tab, changed, removed and brought back", async () => {
    const user = userEvent.setup();
    render(<Project id={ID} />);
    await user.type(box(), "github.com/anna/help{Enter}");
    const open = screen.getByRole("link", { name: /^Open your project/ });
    expect([open.getAttribute("href"), open.getAttribute("target"), open.getAttribute("rel")]).toEqual(["https://github.com/anna/help", "_blank", "noopener noreferrer"]);
    expect(JSON.parse(localStorage.getItem("plainly.v1")!).links).toEqual({ [ID]: "https://github.com/anna/help" });
    await user.click(screen.getByRole("button", { name: /^Change/ }));
    await user.type(box(), "-centre{Escape}");
    expect(get().links[ID]).toBe("https://github.com/anna/help");
    await user.click(screen.getByRole("button", { name: /^Change/ }));
    await user.type(box(), "-centre{Enter}");
    expect(get().links[ID]).toBe("https://github.com/anna/help-centre");
    await user.click(screen.getByRole("button", { name: /^Remove/ }));
    expect([get().links, box()]).toEqual([{}, expect.anything()]);
  });
  it.each([
    ["", "This is not a web address."], ["my project", "This is not a web address."], ["javascript:alert(1)", "This is not a web address."], ["ftp://a.example", "This is not a web address."],
    ["http://a.example", "The link must start with https://."], [`https://a.example/${"x".repeat(500)}`, "This link is too long."],
  ])("refuses %s, and keeps it in the box", async (text, why) => {
    const user = userEvent.setup();
    render(<Project id={ID} />);
    if (text) { await user.click(box()); await user.paste(text); }
    await user.click(screen.getByRole("button", { name: "Save link" }));
    expect(screen.getByRole("alert").textContent).toContain(why);
    expect([get().links, (box() as HTMLInputElement).value]).toEqual([{}, text]);
  });
});

it("an unknown project shows a link back", () => {
  render(<Project id="nope" />);
  expect(document.querySelector('a[href="/practice"]')).toBeTruthy();
});

it("reads every example as the thing that it becomes", () => {
  expect(PROJECTS.map((p) => readExample(p.example).kind)).toEqual(["terminal", "report", "list", "terminal", "terminal", "terminal", "terminal"]);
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
