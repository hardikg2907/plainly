import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Browser, compile, type Net, serve, type Tab, World } from "./test-browser";

/* The site saves its progress and its texts by itself. These tests say what the account does with them. */

let world: World, server: ReturnType<typeof serve>, answers: (() => Response)[];
beforeAll(async () => { await compile(); }, 60_000);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.spyOn(console, "log").mockImplementation(() => {});
  world = new World((now) => vi.setSystemTime(now));
  server = serve(world);
  answers = [];
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const browser = (over: Partial<Net> = {}) => new Browser(world, { there: () => 50, back: () => 50, online: true, lose: () => null, handle: async (r) => answers.shift()?.() ?? server.api(r), ...over });
const down = () => Response.json({ error: "down" }, { status: 503 });
const finish = (tab: Tab, id: string) => tab.code.finishLesson(id, `q-${id}`, { got: 3, text: `answer ${id}` }, 3);
const write = (tab: Tab, text: string) => tab.code.saveDraft("l-q-four", { day: "2026-12-30", stage: "write", text, set: 0, picks: [], at: 0 });
const lessons = (tab: Tab) => Object.keys(tab.code.get().lessons).sort();
const account = async (sub = "ann") => Object.keys((await server.progress(sub))?.lessons ?? {}).sort();
const text = (b: Browser, id: string) => b.data.get(`plainly.draft.${id}`) ?? null;
const arrive = (b: Browser, tab: Tab, sub = "ann") => { b.cookie = `${sub} ${world.now}`; return world.during(tab.code.arrive()); };
async function signedIn(sub = "ann", id?: string, b = browser()) {
  const tab = await b.open();
  if (id) finish(tab, id);
  await arrive(b, tab, sub);
  await world.pass(5000);
  return { b, tab };
}
/** A page that saves without the account part, as before it is loaded. */
function savedAlone(b: Browser, change: (p: { lessons: Record<string, unknown>; activeDays: string[] }) => void) {
  const p = JSON.parse(b.data.get("plainly.v1")!) as Parameters<typeof change>[0];
  change(p);
  b.data.set("plainly.v1", JSON.stringify(p));
}

/** The browser saves nothing that makes its data larger than `most` characters. */
function limit(b: Browser, most: number) {
  const save = b.save.bind(b);
  b.save = (from, key, value) => {
    const all = [...b.data].reduce((n, [k, v]) => n + (k === key ? 0 : k.length + v.length), 0);
    if (value !== null && all + key.length + value.length > most) throw new DOMException("full", "QuotaExceededError");
    save(from, key, value);
  };
}
const size = (b: Browser) => [...b.data].reduce((n, [k, v]) => n + k.length + v.length, 0);
const news = async (...tabs: Tab[]) => { await world.pass(70_000); for (const t of tabs) { t.tell("online"); await world.pass(5000); } };

describe("a browser with little room", () => {
  it.each([false, true])("does not take a text that did not fit for a removed one, also when the site saves before the account part is there: %s", async (saves) => {
    const { b, tab } = await signedIn("ann", "one"), { b: farB, tab: far } = await signedIn();
    far.box("two-models").type("x".repeat(15_000));
    finish(far, "two");
    await world.pass(70_000);
    // Enough for the record, and not for the text a second time.
    limit(b, size(b) + 25_000);
    tab.tell("online");
    await world.pass(3000);
    expect([lessons(tab), text(b, "two-models")]).toEqual([["one", "two"], null]);
    tab.close();
    if (saves) savedAlone(b, (p) => { p.lessons.three = { step: "", done: "2026-12-30" }; });
    await b.open();
    await news(far);
    expect((await server.progress("ann"))!.work["two-models"]?.text).toHaveLength(15_000);
    expect(text(farB, "two-models")).toHaveLength(15_000);
  });
  it("comes to rest when neither the record nor the text fits", async () => {
    const { b, tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
    far.box("two-models").type("a text of the other device ".repeat(20));
    await world.pass(70_000);
    limit(b, size(b) + 100);
    let tries = 0;
    const save = b.save;
    b.save = (from, key, value) => { if (key.startsWith("plainly.draft.") && ++tries > 3) throw new Error("It never comes to rest."); save(from, key, value); };
    tab.tell("online");
    await world.pass(5000);
    expect(tries).toBeGreaterThan(0);
    expect(tries).toBeLessThan(4);
  });
  it("leaves a text on the screen that it could not save, and later keeps both", async () => {
    const { b, tab } = await signedIn("ann", "one"), { tab: far } = await signedIn(), box = tab.box("two-models"), save = b.save;
    box.type("short");
    await news(far);
    // The one of the other device fits, and this one does not.
    const long = `short, and now much longer ${"x".repeat(5000)}`;
    limit(b, size(b) + 1000);
    box.type(long);
    far.box("two-models").type("of the other device");
    await news(tab);
    expect([box.text, text(b, "two-models")]).toEqual([long, "of the other device"]);
    b.save = save;
    box.type(`${long}!`);
    await news(tab);
    const { work, kept } = (await server.progress("ann"))!;
    expect(work["two-models"]?.text).toBe(`${long}!`);
    expect(kept["work.two-models"]?.map((k) => k.text)).toEqual(["of the other device"]);
  });
  it("sends everything again when it has no record, also a text that is not the one in the account", async () => {
    const { b, tab } = await signedIn("ann", "one"), box = tab.box("two-models");
    box.type("in the account");
    await world.pass(70_000);
    tab.close();
    b.data.delete("plainly.record");
    savedAlone(b, (p) => { p.lessons.two = { step: "", done: "2026-12-30" }; });
    b.data.set("plainly.draft.two-models", "only here");
    b.sent.length = 0;
    const next = await b.open();
    await world.pass(200_000);
    expect(b.sent.filter((r) => r.method === "POST")).toHaveLength(1);
    expect(await world.during(next.code.flush())).toBe(true);
    const p = (await server.progress("ann"))!, all = [p.work["two-models"], ...(p.kept["work.two-models"] ?? [])];
    expect(Object.keys(p.lessons).sort()).toEqual(["one", "two"]);
    expect(all.map((w) => w?.text).sort()).toEqual(["in the account", "only here"]);
  });
  it("does not say that everything is in the other account when it has no record", async () => {
    const { b, tab } = await signedIn("ann", "one");
    tab.close();
    b.data.delete("plainly.record");
    savedAlone(b, (p) => { p.lessons.two = { step: "", done: "2026-12-30" }; });
    b.net.online = false;
    const next = await b.open();
    b.net.online = true;
    expect(await arrive(b, next, "bob")).toMatchObject({ kind: "other", unsent: true });
  });
});

it("follows a reader who removed the data of this site in an open tab", async () => {
  const { b, tab } = await signedIn("ann", "one");
  await world.during(tab.code.signOut(false));
  b.data.clear();
  finish(tab, "two");
  tab.tell("focus");
  await world.pass(1000);
  expect([lessons(tab), tab.reloads, b.data.has("plainly.v1")]).toEqual([["two"], 0, true]);
});

describe("what the site saved while no page followed it", () => {
  it("goes to the account at the next visit", async () => {
    const { b, tab } = await signedIn("ann", "one");
    tab.close();
    await world.pass(1000);
    savedAlone(b, (p) => { p.lessons.two = { step: "", done: "2026-12-30" }; });
    b.data.set("plainly.draft.two-models", "my reasons");
    const next = await b.open();
    await world.pass(20_000);
    expect(lessons(next)).toEqual(["one", "two"]);
    expect(await account()).toEqual(["one", "two"]);
    expect((await server.progress("ann"))!.work["two-models"]).toEqual({ text: "my reasons" });
    expect(next.code.useAccount()?.kind).toBe("saved");
  });
  it("is in the account before a sign-out removes it here", async () => {
    const { b, tab } = await signedIn("ann", "one");
    b.data.set("plainly.draft.two-models", "written in another tab");
    expect(await world.during(tab.code.flush())).toBe(true);
    expect(await world.during(tab.code.signOut(false))).toBe(true);
    expect((await server.progress("ann"))!.work["two-models"]?.text).toBe("written in another tab");
    expect([...b.data.keys()].filter((k) => k !== "plainly.turn")).toEqual([]);
  });
  it("stays, also when an older page saved without a finished lesson", async () => {
    const { b, tab } = await signedIn("ann", "one");
    tab.close();
    await world.pass(1000);
    savedAlone(b, (p) => { p.lessons = { two: { step: "", done: "2026-12-30" } }; p.activeDays = []; });
    const next = await b.open();
    await world.pass(20_000);
    expect(lessons(next)).toEqual(["one", "two"]);
    expect(next.code.get().activeDays).toEqual(["2026-12-30"]);
    expect(await account()).toEqual(["one", "two"]);
  });
});

it("counts a lesson as finished again when its answer came before the account part was there", async () => {
  const { b, tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
  tab.close();
  await world.pass(1000);
  far.startOver();
  await world.pass(20_000);
  const p = JSON.parse(b.data.get("plainly.v1")!) as { marks: Record<string, object[]> };
  p.marks["q-one"]!.push({ day: "2026-12-30", got: 3, of: 3, kind: "lesson", text: "a second time" });
  b.data.set("plainly.v1", JSON.stringify(p));
  await news(await b.open(), far);
  expect(await account()).toEqual(["one"]);
  expect(lessons(far)).toEqual(["one"]);
});

it("takes an old text that the reader wrote again for a new one, also before the account part is there", async () => {
  const { b, tab } = await signedIn(), { tab: far } = await signedIn();
  tab.box("two-models").type("first");
  await news(tab, far);
  far.box("two-models").type("second");
  await news(far, tab);
  tab.close();
  expect(text(b, "two-models")).toBe("second");
  b.data.set("plainly.draft.two-models", "first");
  await news(await b.open());
  expect((await server.progress("ann"))!.work["two-models"]?.text).toBe("first");
});

describe("a link to a project", () => {
  const MINE = "https://a.example/mine", THEIRS = "https://a.example/theirs";
  const links = (tab: Tab) => tab.code.get().links, inAccount = async () => (await server.progress("ann"))!.links;
  /** What a page with the code from before the links leaves behind. */
  function savedByOlder(b: Browser) {
    for (const key of ["plainly.v1", "plainly.record"]) {
      const x = JSON.parse(b.data.get(key) ?? "null") as { links?: unknown; of?: string; p?: { links?: unknown; times: Record<string, number> } } | null;
      if (!x) continue;
      const p = x.p ?? x;
      delete p.links;
      if (x.p) x.p.times = Object.fromEntries(Object.entries(x.p.times).filter(([k]) => !k.startsWith("link.")));
      b.data.set(key, JSON.stringify(x));
    }
  }
  it("goes to the other device, and stays removed after its removal", async () => {
    const { tab } = await signedIn(), { tab: far } = await signedIn();
    tab.code.saveLink("p", MINE);
    await news(tab, far);
    expect(links(far)).toEqual({ p: MINE });
    far.code.saveLink("p", null);
    await news(far, tab);
    expect([links(tab), links(far), await inAccount()]).toEqual([{}, {}, {}]);
  });
  it("goes with “Start over”, and comes back with its undo", async () => {
    const { tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
    tab.code.saveLink("p", MINE);
    await news(tab, far);
    tab.startOver();
    await world.pass(3000);
    expect(links(tab)).toEqual({});
    tab.undo();
    await news(tab, far);
    expect([links(tab), links(far)]).toEqual([{ p: MINE }, { p: MINE }]);
    tab.startOver();
    await news(tab, far);
    expect([links(tab), links(far), await inAccount()]).toEqual([{}, {}, {}]);
  });
  it("comes from a file to every device, and its undo brings the ones from before back", async () => {
    const { tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
    tab.code.saveLink("p", MINE);
    await news(tab, far);
    tab.importAll({ data: { ...tab.code.empty(), links: { q: THEIRS } }, texts: new Map() });
    await world.pass(20_000);
    await news(tab, far);
    expect([links(tab), links(far), await inAccount()]).toEqual([{ q: THEIRS }, { q: THEIRS }, { q: THEIRS }]);
    tab.undo();
    await world.pass(130_000);
    await news(tab, far);
    expect([links(tab), links(far), await inAccount()]).toEqual([{ p: MINE }, { p: MINE }, { p: MINE }]);
  });
  it("outlives a page with older code in a browser without an account", async () => {
    const b = browser(), tab = await b.open();
    tab.code.saveLink("p", MINE);
    tab.close();
    savedByOlder(b);
    const next = await b.open();
    expect(links(next)).toEqual({ p: MINE });
    next.code.saveLink("p", null);
    next.close();
    savedByOlder(b);
    expect(links(await b.open())).toEqual({});
  });
  it("outlives a page with older code in a browser with an account", async () => {
    const { b, tab } = await signedIn(), { tab: far } = await signedIn();
    tab.code.saveLink("p", MINE);
    await news(tab);
    savedByOlder(b);
    tab.tell("storage", { key: "plainly.v1" });
    tab.tell("storage", { key: "plainly.record" });
    await news(tab, far);
    expect([links(tab), links(far), await inAccount()]).toEqual([{ p: MINE }, { p: MINE }, { p: MINE }]);
    tab.close();
    savedByOlder(b);
    const next = await b.open();
    await world.pass(3000);
    expect((JSON.parse(b.data.get("plainly.v1")!) as { links: unknown }).links).toEqual({ p: MINE });
    await news(next, far);
    expect([links(next), links(far), await inAccount()]).toEqual([{ p: MINE }, { p: MINE }, { p: MINE }]);
  });
  it("gives way to a newer one from the account after a page with older code", async () => {
    const { b, tab } = await signedIn(), { tab: far } = await signedIn();
    tab.code.saveLink("p", MINE);
    tab.code.saveLink("q", MINE);
    await news(tab, far);
    tab.close();
    savedByOlder(b);
    far.code.saveLink("p", THEIRS);
    far.code.saveLink("q", null);
    await news(far);
    const next = await b.open();
    await news(next, far);
    for (const t of [next, far]) expect(links(t)).toEqual({ p: THEIRS });
  });
  it("arrives when a page with older code has already asked for the news", async () => {
    const { b, tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
    far.code.saveLink("p", THEIRS);
    await news(far, tab);
    tab.close();
    savedByOlder(b);
    b.data.delete("plainly.links");
    const next = await b.open();
    await news(next);
    expect(links(next)).toEqual({ p: THEIRS });
  });
  it("does not come back for the next reader of this browser", async () => {
    const { b, tab } = await signedIn();
    tab.code.saveLink("p", MINE);
    await news(tab);
    await world.during(tab.code.signOut(false));
    expect([...b.data.keys()].filter((k) => /links|v1/.test(k))).toEqual([]);
    // A sign-out in a page with older code leaves the copy, with an older turn.
    b.data.set("plainly.links", JSON.stringify(["0.1", { p: MINE }]));
    b.data.set("plainly.v1", JSON.stringify({ v: 1 }));
    expect(links(await b.open())).toEqual({});
  });
});

describe("two tabs of one browser", () => {
  it("both keep their work when each saves over the other", async () => {
    const { b, tab } = await signedIn(), other = await b.open();
    await world.pass(3000);
    b.lag = 300;
    finish(tab, "one");
    await world.pass(20);
    // This tab did not hear of it yet, so it saves without it.
    other.code.finishDrill("two");
    await world.pass(20_000);
    for (const t of [tab, other]) expect([lessons(t), Object.keys(t.code.get().drills)]).toEqual([["one"], ["two"]]);
    expect(await account()).toEqual(["one"]);
    expect(Object.keys((await server.progress("ann"))!.drills)).toEqual(["two"]);
  });
  it("keep a text when its page loads again at once, and the other tab saves in between", async () => {
    const { b, tab } = await signedIn(), other = await b.open();
    await world.pass(3000);
    b.lag = 200;
    other.code.saveStep("one", "b");
    await world.pass(250);
    write(tab, "just written");
    // The other tab puts its step into the record now.
    await world.pass(60);
    tab.reload();
    await world.pass(90_000);
    for (const t of [tab, other]) expect(t.code.get().drafts["l-q-four"]?.text).toBe("just written");
    expect((await server.progress("ann"))!.drafts["l-q-four"]?.text).toBe("just written");
  });
  it("keep a text from before any other progress", async () => {
    const { b, tab } = await signedIn();
    tab.box("two-models").type("the first thing");
    await world.pass(10);
    expect(b.data.has("plainly.v1")).toBe(false);
    tab.reload();
    await world.pass(90_000);
    expect(text(b, "two-models")).toBe("the first thing");
    expect((await server.progress("ann"))!.work["two-models"]?.text).toBe("the first thing");
  });
  it("do not take a removed text for a lost one", async () => {
    const { b, tab } = await signedIn(), other = await b.open();
    write(tab, "a thought");
    await world.pass(70_000);
    tab.code.dropDraft("l-q-four");
    await world.pass(70_000);
    for (const t of [tab, other]) expect(t.code.get().drafts).toEqual({});
    expect((await server.progress("ann"))!.drafts).toEqual({});
  });
});

describe("a text in an open box", () => {
  it("does not replace another device's text unseen when it comes from a second tab", async () => {
    const { b, tab } = await signedIn(), other = await b.open(), { tab: far } = await signedIn();
    await world.pass(5000);
    far.box("two-models").type("from the other device");
    await world.pass(70_000);
    b.lag = 300;
    tab.tell("online");
    await world.pass(60);
    other.box("two-models").type("written here");
    // The answer comes before this tab hears of the text in the other one.
    await world.pass(130_000);
    const p = (await server.progress("ann"))!;
    expect(p.work["two-models"]?.text).toBe("written here");
    expect(p.kept["work.two-models"]?.map((k) => k.text)).toEqual(["from the other device"]);
  });
  it("changes when the account has a newer one", async () => {
    const { tab } = await signedIn(), { tab: far } = await signedIn();
    const box = tab.box("two-models"), theirs = far.box("two-models");
    box.type("first");
    await world.pass(70_000);
    far.tell("online");
    await world.pass(5000);
    expect(theirs.text).toBe("first");
    theirs.type("first and second");
    await world.pass(70_000);
    tab.tell("online");
    await world.pass(5000);
    expect(box.text).toBe("first and second");
  });
  it("is never replaced while the reader types, and the other one is kept", async () => {
    const { b, tab } = await signedIn(), { tab: far } = await signedIn();
    const box = tab.box("two-models");
    far.box("two-models").type("from the other device");
    await world.pass(70_000);
    tab.tell("online");
    await world.pass(75); // The answer is on its way.
    box.type("what I type now");
    await world.pass(5000);
    expect(box.text).toBe("what I type now");
    expect(text(b, "two-models")).toBe("what I type now");
    await world.pass(70_000);
    expect((await server.progress("ann"))!.work["two-models"]?.text).toBe("what I type now");
    expect(tab.code.view().kept["work.two-models"]?.map((k) => k.text)).toEqual(["from the other device"]);
  });
  it("keeps the code that it began from", async () => {
    const { b, tab } = await signedIn(), { b: farB, tab: far } = await signedIn();
    tab.box("one.b.done", "start\n", true).type("start\nmine");
    await world.pass(70_000);
    far.tell("online");
    await world.pass(5000);
    expect(text(farB, "one.b.done")).toBe(text(b, "one.b.done"));
    expect(JSON.parse(text(farB, "one.b.done")!)).toEqual(["start\n", "start\nmine"]);
    expect(far.box("one.b.done", "start\n", true).text).toBe("start\nmine");
  });
});

it("keeps the code of the last part of a build when another device gave other answers", async () => {
  const { tab } = await signedIn(), { tab: far } = await signedIn(), { tab: third } = await signedIn(), id = "one.b.done";
  const answer = (t: Tab, x: string) => t.code.saveGaps("one", "b", { at: 1, typed: [[x]], right: [[x]], shown: [] });
  answer(tab, "a");
  tab.box(id, "first a", true).type("my work");
  await news(tab, far, third);
  answer(far, "b");
  await news(far, tab, third, tab);
  for (const t of [tab, third]) {
    expect(t.box(id, "first b", true).text).toBe("first b");
    expect(t.code.view().kept[`work.${id}`]).toMatchObject([{ text: "my work", on: "first a" }]);
  }
  expect((await server.progress("ann"))!.kept[`work.${id}`]).toHaveLength(1);
});

describe("a tab that saves late", () => {
  it("brings nothing back after a sign-out", async () => {
    const { b, tab } = await signedIn("ann", "one"), other = await b.open(), box = other.box("two-models");
    await world.pass(5000);
    b.lag = 400;
    await world.during(tab.code.signOut(false), 10);
    finish(other, "two");
    box.type("late");
    await world.pass(5000);
    expect([b.data.has("plainly.v1"), text(b, "two-models"), other.reloads]).toEqual([false, null, 1]);
  });
  it("brings nothing into the account of another person", async () => {
    await signedIn("bob", "three");
    const { b, tab } = await signedIn("ann", "one"), other = await b.open();
    await world.pass(5000);
    await world.during(tab.code.signOut(true));
    const found = await arrive(b, tab, "bob");
    if (found.kind !== "other") throw new Error(found.kind);
    b.lag = 400;
    await world.during(found.useAccount(), 10);
    finish(other, "two");
    other.box("two-models").type("Ann's words");
    await world.pass(100_000);
    for (const t of [tab, other]) expect(lessons(t)).toEqual(["three"]);
    expect(text(b, "two-models")).toBeNull();
    expect(await account("bob")).toEqual(["three"]);
    expect((await server.progress("bob"))!.work).toEqual({});
  });
  it("keeps the progress here when a sign-out waited for the server", async () => {
    let ms = 50;
    const { b, tab } = await signedIn("ann", "one", browser({ there: () => ms })), other = await b.open();
    await world.pass(5000);
    expect(await world.during(tab.code.flush())).toBe(true);
    ms = 3000;
    const leaving = tab.code.signOut(false);
    await world.pass(1000);
    finish(other, "two");
    expect(await world.during(leaving)).toBe(false);
    expect(lessons(tab)).toEqual(["one", "two"]);
    expect([tab.code.useAccount(), b.data.has("plainly.owner")]).toEqual([null, true]);
    ms = 50;
    expect((await arrive(b, tab)).kind).toBe("done");
    expect(await account()).toEqual(["one", "two"]);
  });
  it("loads again when Back shows it as it was before the sign-in", async () => {
    await signedIn("ann", "one");
    const b = browser(), page = await b.open();
    finish(page, "two");
    await world.pass(100);
    page.tell("pagehide");
    // The browser keeps the page, and it hears nothing.
    const tell = page.tell.bind(page);
    page.tell = () => {};
    const signed = await b.open(), found = await arrive(b, signed);
    if (found.kind !== "ask") throw new Error(found.kind);
    await world.during(found.add());
    await world.pass(5000);
    signed.close();
    page.tell = tell;
    page.tell("pageshow", { persisted: true });
    write(page, "typed at once");
    expect(Object.keys((JSON.parse(b.data.get("plainly.v1")!) as { lessons: object }).lessons).sort()).toEqual(["one", "two"]);
    await world.pass(60_000);
    expect(page.reloads).toBe(1);
    expect(lessons(page)).toEqual(["one", "two"]);
    expect(await account()).toEqual(["one", "two"]);
  });
});

describe("an account that was deleted on another device", () => {
  it("leaves the progress here, for nobody", async () => {
    const { tab: near } = await signedIn("ann", "one"), { b, tab } = await signedIn();
    finish(tab, "two");
    await world.pass(5000);
    await world.during(near.code.deleteAccount(false));
    tab.tell("online");
    await world.pass(5000);
    expect(tab.code.useAccount()).toBeNull();
    expect(lessons(tab)).toEqual(["one", "two"]);
    expect([...b.data.keys()].filter((k) => /account|owner|record|clear/.test(k))).toEqual([]);
    await world.pass(60_000);
    // A new login makes a new account from it, without a question.
    expect(await arrive(b, tab)).toEqual({ kind: "done", moved: true });
    expect(await account()).toEqual(["one", "two"]);
  });
  it("is found at a sign-out too, and then nothing is removed", async () => {
    for (const leave of [(t: Tab) => t.code.flush(), (t: Tab) => t.code.signOutEverywhere()]) {
      server = serve(world);
      const { tab: near } = await signedIn("ann", "one"), { tab } = await signedIn();
      await world.during(near.code.deleteAccount(false));
      write(tab, "only here");
      expect(await world.during<boolean | null>(leave(tab))).toBeFalsy();
      expect(tab.code.useAccount()).toBeNull();
      expect(lessons(tab)).toEqual(["one"]);
    }
  });
  it("can be deleted again when the first answer was lost", async () => {
    let lose = false;
    const { tab } = await signedIn("ann", "one", browser({ lose: () => (lose ? "answer" : null) }));
    lose = true;
    await expect(world.during(tab.code.deleteAccount(true))).rejects.toThrow("we don’t know if your account is deleted");
    expect(tab.code.useAccount()).not.toBeNull();
    lose = false;
    await world.during(tab.code.deleteAccount(true));
    expect([tab.code.useAccount(), lessons(tab)]).toEqual([null, ["one"]]);
  });
  it("gives back what was put aside for it", async () => {
    await signedIn("ann", "one");
    const b = browser(), tab = await b.open();
    finish(tab, "two");
    tab.box("two-models").type("put aside");
    const found = await arrive(b, tab);
    if (found.kind !== "ask") throw new Error(found.kind);
    await world.during(found.useAccount());
    await world.pass(3000);
    expect([lessons(tab), text(b, "two-models")]).toEqual([["one"], null]);
    await world.during(tab.code.deleteAccount(true));
    expect([lessons(tab), text(b, "two-models"), b.data.has("plainly.guest")]).toEqual([["one", "two"], "put aside", false]);
  });
});

it("keeps what was put aside until all of it fits into the browser again", async () => {
  const b = browser(), tab = await b.open();
  finish(tab, "three");
  tab.box("two-models").type("x".repeat(5000));
  await signedIn("ann", "one");
  const found = await arrive(b, tab);
  if (found.kind !== "ask") throw new Error(found.kind);
  await world.during(found.useAccount());
  await world.pass(5000);
  limit(b, 9000);
  await world.during(tab.code.signOut(false));
  expect([lessons(tab), text(b, "two-models")]).toEqual([["three"], null]);
  expect(b.data.get("plainly.guest")).toContain("xxxxx");
});

describe("after the session ended", () => {
  it("nobody knows what the account has, so no sign-out removes the progress by itself", async () => {
    const { tab } = await signedIn("ann", "one");
    expect(await world.during(tab.code.flush())).toBe(true);
    answers = [() => Response.json({ error: "signed-out" }, { status: 401 })];
    tab.tell("online");
    await world.pass(5000);
    expect(tab.code.useAccount()?.kind).toBe("ended");
    expect(await world.during(tab.code.flush())).toBe(false);
    expect(await world.during(tab.code.signOut(false))).toBe(false);
    expect(lessons(tab)).toEqual(["one"]);
    expect(await world.during(tab.code.signOut(false, true))).toBe(true);
    expect(lessons(tab)).toEqual([]);
  });
});

describe("sign out on all devices", () => {
  it("says that it does not know when the answer was lost", async () => {
    let lose = false;
    const { tab } = await signedIn("ann", "one", browser({ lose: () => (lose ? "answer" : null) }));
    lose = true;
    await expect(world.during(tab.code.signOutEverywhere())).rejects.toThrow("we don’t know if it worked");
    lose = false;
    // The first one worked, so this session ended with the others.
    await expect(world.during(tab.code.signOutEverywhere())).rejects.toThrow("You are signed out in this browser");
    expect(lessons(tab)).toEqual(["one"]);
  });
  it("keeps work here that is not in the account", async () => {
    const { tab } = await signedIn("ann", "one");
    answers = [down];
    finish(tab, "two");
    expect(await world.during(tab.code.signOutEverywhere())).toBe(false);
    expect(lessons(tab)).toEqual(["one", "two"]);
    expect(await account()).toEqual(["one"]);
  });
});

describe("Start over", () => {
  it("ends its hold with the undo, in every tab", async () => {
    const { b, tab } = await signedIn("ann", "one"), other = await b.open();
    await world.pass(5000);
    tab.startOver();
    await world.pass(3000);
    expect(other.code.heldFor()).toBeGreaterThan(7000);
    tab.undo();
    // The other tab sends at once, and it must not send the clear.
    other.hide();
    await world.pass(3000);
    expect([tab.code.heldFor(), other.code.heldFor()]).toEqual([0, 0]);
    expect((await server.progress("ann"))!.undone).toHaveLength(1);
    for (const { body } of b.sent) expect(body?.changes.cleared ?? null).toBeNull();
  });
  /** Two devices with the same notes and the same code. */
  async function withTexts() {
    const one = await signedIn("ann", "one"), two = await signedIn();
    one.tab.box("two-models").type("my reasons");
    one.tab.box("one.b.done", "start", true).type("my code");
    await world.pass(70_000);
    two.tab.tell("online");
    await world.pass(5000);
    return { b: one.b, tab: one.tab, farB: two.b, far: two.tab };
  }
  const TEXTS = { "one.b.done": '["start","my code"]', "two-models": "my reasons" };
  const texts = (b: Browser) => Object.fromEntries([...b.data].filter(([k]) => k.startsWith("plainly.draft.")).map(([k, v]) => [k.slice(14), v] as const).sort(([a], [b]) => (a < b ? -1 : 1)));
  it("deletes the texts of drills and builds too, in the account and on the other devices", async () => {
    const { b, tab, farB, far } = await withTexts(), box = far.box("two-models"), other = (await b.open()).box("two-models");
    expect([texts(farB), box.text, other.text]).toEqual([TEXTS, "my reasons", "my reasons"]);
    tab.startOver();
    await world.pass(5000);
    expect([texts(b), other.text]).toEqual([{}, ""]);
    await world.pass(15_000);
    // A text that was written there after the clear stays.
    far.box("explain-rag").type("new notes");
    far.tell("online");
    await world.pass(70_000);
    expect([texts(farB), box.text]).toEqual([{ "explain-rag": "new notes" }, ""]);
    tab.tell("online");
    await world.pass(5000);
    expect(texts(b)).toEqual({ "explain-rag": "new notes" });
    expect((await server.progress("ann"))!.work).toEqual({ "explain-rag": { text: "new notes" } });
  });
  it.each([[5000, "at once"], [15_000, "late"]])("brings the texts back everywhere with its undo (%i ms, %s)", async (ms) => {
    const { b, tab, farB, far } = await withTexts(), other = await b.open(), box = other.box("two-models");
    await world.pass(5000);
    // The second tab has just written this, and the first one did not hear of it.
    other.box("explain-rag").type("just written");
    tab.startOver();
    await world.pass(ms);
    far.tell("online");
    await world.pass(1000);
    expect(box.text).toBe("");
    tab.undo();
    await world.pass(130_000);
    far.tell("online");
    await world.pass(5000);
    for (const x of [b, farB]) expect(texts(x)).toEqual({ ...TEXTS, "explain-rag": "just written" });
    expect(box.text).toBe("my reasons");
    expect(Object.keys((await server.progress("ann"))!.work).sort()).toEqual(["explain-rag", "one.b.done", "two-models"]);
  });
  it("keeps both texts when the reader wrote in the same box before the undo", async () => {
    const { b, tab } = await withTexts();
    tab.startOver();
    await world.pass(2000);
    tab.box("two-models").type("others");
    await world.pass(2000);
    tab.undo();
    await world.pass(130_000);
    const p = (await server.progress("ann"))!;
    expect([texts(b)["two-models"], p.work["two-models"]!.text, p.kept["work.two-models"]!.map((k) => k.text)]).toEqual(["others", "others", ["my reasons"]]);
  });
  it("of an older page leaves the texts where they are, also on the other devices", async () => {
    const { b, tab, farB, far } = await withTexts();
    farB.net.online = false;
    far.box("explain-rag").type("not sent yet");
    await world.pass(2000);
    tab.code.tellClear();
    tab.code.replaceAll(tab.code.empty());
    await world.pass(20_000);
    farB.net.online = true;
    far.tell("online");
    await world.pass(70_000);
    tab.tell("online");
    await world.pass(5000);
    for (const t of [tab, far]) expect(lessons(t)).toEqual([]);
    for (const x of [b, farB]) expect(texts(x)).toEqual({ ...TEXTS, "explain-rag": "not sent yet" });
  });
  it("takes the texts of a device that hears only later of it and of an older file after it", async () => {
    const { b, tab, farB, far } = await withTexts();
    tab.startOver();
    await world.pass(20_000);
    tab.importAll({ data: { ...tab.code.empty(), activeDays: ["2026-11-02"] } });
    await world.pass(20_000);
    far.tell("online");
    await world.pass(70_000);
    for (const x of [b, farB]) expect(texts(x)).toEqual({});
    expect((await server.progress("ann"))!.work).toEqual({});
  });
  it("can be undone late, and then every device has everything", async () => {
    const { b, tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
    tab.startOver();
    await world.pass(15_000);
    finish(far, "two");
    await world.pass(5000);
    tab.tell("online");
    await world.pass(5000);
    tab.undo();
    await world.pass(130_000);
    far.tell("online");
    await world.pass(5000);
    for (const t of [tab, far, await b.open()]) expect(lessons(t)).toEqual(["one", "two"]);
    expect(await account()).toEqual(["one", "two"]);
  });
  it("can be undone late, also for work that only the other device had", async () => {
    const { tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
    finish(far, "two");
    await world.pass(5000);
    expect(await account()).toEqual(["one", "two"]);
    tab.startOver();
    await world.pass(15_000);
    expect(await account()).toEqual([]);
    tab.undo();
    await world.pass(130_000);
    // The other device heard of nothing until now.
    far.tell("online");
    await world.pass(10_000);
    expect(await account()).toEqual(["one", "two"]);
  });
  it("leaves nothing of the old progress in the browser when its undo is over", async () => {
    const answers = (b: Browser) => [...b.data.values()].some((v) => v.includes("answer one"));
    const { b, tab } = await signedIn("ann", "one");
    b.net.online = false;
    tab.startOver();
    await world.pass(5000);
    expect(answers(b)).toBe(true);
    await world.pass(10_000);
    expect(answers(b)).toBe(false);
    // The page closed before that.
    const { b: other, tab: closes } = await signedIn("bob", "one");
    closes.startOver();
    await world.pass(5000);
    closes.close();
    other.net.online = false;
    await world.pass(20_000);
    await other.open();
    await world.pass(1000);
    expect(answers(other)).toBe(false);
  });
  it("stays undone for a device that knows only an older one", async () => {
    const { tab } = await signedIn("ann", "one"), { b: farB, tab: far } = await signedIn();
    for (let i = 0; i < 3; i++) {
      tab.startOver();
      await world.pass(15_000);
      if (i === 0) {
        far.tell("online");
        await world.pass(5000);
        expect(lessons(far)).toEqual([]);
        farB.net.online = false;
        finish(far, "two");
      }
      tab.undo();
      await world.pass(20_000);
    }
    farB.net.online = true;
    far.tell("online");
    await world.pass(130_000);
    tab.tell("online");
    await world.pass(5000);
    for (const t of [tab, far]) expect(lessons(t)).toEqual(["one", "two"]);
    expect(await account()).toEqual(["one", "two"]);
  });
  it("stays undone when it happens again", async () => {
    const { tab } = await signedIn("ann", "one"), { tab: far } = await signedIn();
    for (let i = 0; i < 3; i++) {
      tab.startOver();
      await world.pass(15_000);
      // This device takes each one, so it knows them all.
      far.tell("online");
      await world.pass(5000);
      tab.undo();
      await world.pass(20_000);
    }
    expect((await server.progress("ann"))!.undone).toHaveLength(3);
    far.tell("online");
    await world.pass(5000);
    for (const t of [tab, far]) expect(lessons(t)).toEqual(["one"]);
    expect(await account()).toEqual(["one"]);
  });
  it("does not reach the account after an undo when the browser saves nothing", async () => {
    const { b, tab } = await signedIn("ann", "one");
    b.save = () => { throw new DOMException("full", "QuotaExceededError"); };
    b.sent.length = 0;
    tab.startOver();
    tab.tell("online");
    await world.pass(9000);
    expect(await account()).toEqual(["one"]);
    tab.undo();
    await world.pass(130_000);
    expect(lessons(tab)).toEqual(["one"]);
    expect(await account()).toEqual(["one"]);
    for (const { body } of b.sent) expect(body?.changes.cleared ?? null).toBeNull();
  });
  it("is an import too, and the file wins", async () => {
    const { b, tab } = await signedIn("ann", "one"), { tab: far } = await signedIn(), empty = tab.code.empty();
    tab.importAll({ data: { ...empty, started: "2026-11-02", activeDays: ["2026-11-02"], lessons: { four: { step: "", done: "2026-11-02" } } } });
    await world.pass(20_000);
    far.tell("online");
    await world.pass(5000);
    for (const t of [tab, far, await b.open()]) expect([lessons(t), t.code.get().activeDays]).toEqual([["four"], ["2026-11-02"]]);
  });
  it("is the import of a file with texts too, and they replace the ones of every device", async () => {
    const { b, tab, farB, far } = await withTexts();
    tab.importAll({ data: tab.code.empty(), texts: new Map([["two-models", "from the file"]]), kept: { "work.two-models": [{ text: "newer", at: 1 }, { text: "older", at: 1 }] } });
    await world.pass(20_000);
    far.tell("online");
    await world.pass(5000);
    for (const x of [b, farB]) expect(texts(x)).toEqual({ "two-models": "from the file" });
    for (const t of [tab, far]) {
      expect(t.code.view().kept["work.two-models"]!.map((k) => k.text)).toEqual(["newer", "older"]);
      expect(t.code.textsForFile()).toEqual({ "work.two-models": "from the file", "kept.work.two-models.1": "newer", "kept.work.two-models.2": "older" });
    }
    tab.undo();
    await world.pass(130_000);
    far.tell("online");
    await world.pass(5000);
    for (const x of [b, farB]) expect(texts(x)).toEqual(TEXTS);
    expect((await server.progress("ann"))!.kept).toEqual({});
  });
  it("leaves the texts here with an older file, which has none", async () => {
    const { b, tab, farB, far } = await withTexts();
    tab.importAll({ data: { ...tab.code.empty(), activeDays: ["2026-11-02"] } });
    await world.pass(20_000);
    far.tell("online");
    await world.pass(5000);
    for (const x of [b, farB]) expect(texts(x)).toEqual(TEXTS);
  });
});

it("comes to rest when the clock was ahead and the browser saves nothing", async () => {
  const { b, tab } = await signedIn("ann", "one");
  b.skew = 3_600_000;
  finish(tab, "two");
  b.save = () => { throw new DOMException("full", "QuotaExceededError"); };
  let reads = 0;
  Object.defineProperty(b, "skew", { get: () => { if (++reads > 100_000) throw new Error("It never comes to rest."); return 0; } });
  tab.tell("online");
  await world.pass(60_000);
  expect(reads).toBeLessThan(100_000);
});

describe("progress from before the login", () => {
  const day = "2026-11-02";
  const old = { v: 1, planDays: [1, 2, 3], plans: [], started: day, activeDays: [day], lessons: { one: { step: "", done: day }, two: { step: "b", done: null, beat: 1 } }, marks: { "q-one": [{ day, got: 2, of: 3, kind: "lesson", text: "old" }] }, due: { "q-one": { day: "2026-11-03", gap: 0 } }, drills: { three: day }, drillDays: { three: [day] }, projects: { p: [1, 0] }, links: {}, drafts: { "l-q-two": { day, stage: "write", text: "half", set: 0, picks: [], at: 0 } }, rounds: { one: { step: 1, picks: [0], days: [{ day, got: 2 }] } }, builds: { one: { b: "passed" } }, gaps: { two: { b: { at: 1, typed: [["x"], ["y"]], right: [["x"]], shown: [0] } } } };
  it.each([false, true])("goes to an account and to another device, with texts: %s", async (texts) => {
    const b = browser(), saved = { "two-models": "my reasons", "one.b.done": JSON.stringify(["start", "done"]) };
    b.data.set("plainly.v1", JSON.stringify(old));
    if (texts) for (const [id, t] of Object.entries(saved)) b.data.set(`plainly.draft.${id}`, t);
    const { tab } = await signedIn("ann", undefined, b), { b: farB, tab: far } = await signedIn();
    for (const t of [tab, far]) expect(t.code.get()).toEqual({ ...old, projects: { p: expect.arrayContaining([0, 1]) as number[] } });
    for (const x of [b, farB]) for (const [id, t] of Object.entries(saved)) expect(text(x, id)).toBe(texts ? t : null);
  });
});

it("offers no own old text as one from another device, also when it is from before the login", async () => {
  const b = browser(), day = "2026-11-02";
  b.data.set("plainly.v1", JSON.stringify({ v: 1, started: null, planDays: [1], plans: [], activeDays: [], lessons: {}, marks: {}, due: {}, drills: {}, drillDays: {}, projects: {}, drafts: { "l-q-four": { day, stage: "write", text: "old answer", set: 0, picks: [], at: 0 } }, rounds: {}, builds: {}, gaps: {} }));
  b.data.set("plainly.draft.two-models", "old reasons");
  const { tab } = await signedIn("ann", undefined, b), { tab: far } = await signedIn(), box = far.box("two-models");
  write(tab, "new answer");
  box.type("new reasons");
  for (let i = 0; i < 2; i++) for (const t of [tab, far]) { await world.pass(70_000); t.tell("online"); }
  await world.pass(5000);
  for (const p of [tab.code.view(), far.code.view(), (await server.progress("ann"))!]) expect([p.drafts["l-q-four"]!.text, p.work["two-models"]!.text, p.kept]).toEqual(["new answer", "new reasons", {}]);
});

it("changes nothing in what the site saves", async () => {
  const run = async (withAccount: boolean) => {
    world.now = Date.UTC(2026, 11, 30, 9);
    server = serve(world);
    const b = browser(), tab = await b.open();
    if (withAccount) await arrive(b, tab);
    await world.pass(5000);
    const { code } = tab;
    for (const work of [
      () => code.saveStep("one", "b", 1), () => write(tab, "half"), () => finish(tab, "one"), () => code.finishDrill("two"), () => code.setPlanDays([0, 3]), () => code.toggleProject("p", 2), () => code.toggleProject("p", 1), () => code.toggleProject("p", 2), () => code.saveLink("p", "https://a.example/1"), () => code.saveLink("q", "https://a.example/2"), () => code.saveLink("q", null),
      () => code.saveRound("one", { step: 1, picks: [2] }), () => code.finishRound("one", [0, 1, 2], 2), () => code.saveBuild("one", "b", "shown"), () => code.saveGaps("two", "b", { at: 0, typed: [["x"]], right: [], shown: [] }), () => code.practised(),
      () => tab.box("two-models").type("my reasons"), () => tab.box("one.b.done", "start", true).type("done"), () => code.dropDraft("l-q-four"),
    ]) { work(); await world.pass(20_000); }
    const parts = ["plainly.v1", "plainly.draft.two-models", "plainly.draft.one.b.done"].map((k) => b.data.get(k)!);
    expect(tab.code.hasAccount()).toBe(withAccount);
    return { keys: [...b.data.keys()].filter((k) => /v1|draft|links/.test(k)).sort(), all: [...b.data.keys()].sort(), core: JSON.parse(parts[0]!) as unknown, texts: parts.slice(1) };
  };
  const alone = await run(false), together = await run(true);
  expect(together.core).toEqual(alone.core);
  expect([together.keys, together.texts]).toEqual([alone.keys, alone.texts]);
  // Without an account there is not one key more.
  expect(alone.all).toEqual(alone.keys);
});
