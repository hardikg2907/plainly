import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Arrival } from "./actions";
import { Browser, compile, serve, type Tab, World } from "./test-browser";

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

const browser = () => new Browser(world, { there: () => 50, back: () => 50, online: true, lose: () => null, handle: async (r) => answers.shift()?.() ?? server.api(r) });
const down = () => Response.json({ error: "down" }, { status: 503 });
const finish = (tab: Tab, id: string) => tab.code.finishLesson(id, `q-${id}`, { got: 3, text: `answer ${id}` }, 3);
const write = (tab: Tab, text: string) => tab.code.saveDraft("l-q-four", { day: "2026-12-30", stage: "write", text, set: 0, picks: [], at: 0 });
const lessons = (tab: Tab) => Object.keys(tab.code.get().lessons).sort();
const account = async (sub: string) => Object.keys((await server.progress(sub))?.lessons ?? {}).sort();
/** Google sent the reader back, and the page asks for the account. */
async function arrive(b: Browser, tab: Tab, sub: string): Promise<Arrival> {
  b.cookie = `${sub} ${world.now}`;
  return world.during(tab.code.arrive());
}
/** An account that already has this lesson, from another device. */
async function hasLesson(sub: string, id: string) {
  const b = browser(), tab = await b.open();
  finish(tab, id);
  await arrive(b, tab, sub);
  await world.pass(5000);
  return { b, tab };
}
const as = <K extends Arrival["kind"]>(a: Arrival, kind: K) => { expect(a.kind).toBe(kind); return a as Extract<Arrival, { kind: K }>; };

describe("the arrival after the login", () => {
  it("shows the account in an empty browser", async () => {
    await hasLesson("ann", "one");
    const b = browser(), tab = await b.open();
    expect(await arrive(b, tab, "ann")).toEqual({ kind: "done", moved: false });
    expect(lessons(tab)).toEqual(["one"]);
    expect(tab.code.isEarned()).toBe(false);
    expect(tab.code.readSeen().lessons).toEqual(["one"]);
  });
  it("moves progress of nobody into an empty account", async () => {
    const b = browser(), tab = await b.open(), other = await b.open();
    finish(tab, "one");
    await world.pass(100);
    expect(await arrive(b, tab, "ann")).toEqual({ kind: "done", moved: true });
    expect(await account("ann")).toEqual(["one"]);
    // The other tab goes on, and now it sends too.
    finish(other, "two");
    await world.pass(10_000);
    expect(await account("ann")).toEqual(["one", "two"]);
  });
  it("moves progress from before the login existed once, and then comes to rest", async () => {
    const b = browser(), day = "2026-11-02";
    b.data.set("plainly.v1", JSON.stringify({ v: 1, planDays: [1, 2, 3, 4, 5], plans: [], started: day, activeDays: [day], lessons: { one: { step: "", done: day } }, marks: { "q-one": [{ day, got: 2, of: 3, kind: "lesson", text: "old" }] }, due: { "q-one": { day: "2026-11-03", gap: 0 } }, drills: {}, drillDays: {}, projects: { p: [0, 1] }, drafts: {}, rounds: {}, builds: {}, gaps: {} }));
    const tab = await b.open();
    expect(await arrive(b, tab, "ann")).toEqual({ kind: "done", moved: true });
    await world.pass(3_600_000);
    expect(b.sent.filter((r) => r.method === "POST" && r.path === "/api/progress")).toHaveLength(1);
    expect(tab.code.useAccount()).toMatchObject({ kind: "saved" });
    expect((await server.progress("ann"))).toMatchObject({ lessons: { one: { done: day } }, projects: { p: [0, 1] } });
    await (await b.open()).code.flush();
    expect(b.sent.filter((r) => r.method === "POST" && r.path === "/api/progress")).toHaveLength(1);
  });
  it("asks when both have progress, and adds it", async () => {
    await hasLesson("ann", "one");
    const b = browser(), tab = await b.open();
    finish(tab, "two");
    const ask = as(await arrive(b, tab, "ann"), "ask");
    expect([ask.here, ask.there]).toEqual([{ lessons: 1, answers: 1, days: 1 }, { lessons: 1, answers: 1, days: 1 }]);
    // Nothing changed yet.
    expect(tab.code.hasAccount()).toBe(false);
    expect(lessons(tab)).toEqual(["two"]);
    expect(await account("ann")).toEqual(["one"]);
    await world.during(ask.add());
    expect(lessons(tab)).toEqual(["one", "two"]);
    expect(await account("ann")).toEqual(["one", "two"]);
    expect(b.data.has("plainly.guest")).toBe(false);
  });
  it("puts it aside for “Use only my account”, and brings it back after the sign-out", async () => {
    await hasLesson("ann", "one");
    const b = browser(), tab = await b.open(), other = await b.open();
    finish(tab, "two");
    await world.pass(100);
    const ask = as(await arrive(b, tab, "ann"), "ask");
    await world.during(ask.useAccount());
    await world.pass(10_000);
    expect(lessons(tab)).toEqual(["one"]);
    expect(other.reloads).toBe(1);
    expect(lessons(other)).toEqual(["one"]);
    expect(await account("ann")).toEqual(["one"]);
    await world.during(tab.code.signOut(false));
    await world.pass(1000);
    expect(lessons(tab)).toEqual(["two"]);
    expect(lessons(other)).toEqual(["two"]);
    expect([...b.data.keys()].sort()).toEqual(["plainly.moment", "plainly.seen", "plainly.turn", "plainly.v1"]);
  });
  it("changes nothing after a failure, and can be tried again", async () => {
    await hasLesson("ann", "one");
    const b = browser(), tab = await b.open();
    finish(tab, "two");
    const before = b.data.get("plainly.v1");
    answers = [down];
    expect(await arrive(b, tab, "ann")).toEqual({ kind: "failed" });
    const ask = as(await arrive(b, tab, "ann"), "ask");
    answers = [down];
    await expect(world.during(ask.add())).rejects.toThrow("Nothing changed");
    expect(b.data.get("plainly.v1")).toBe(before);
    expect(b.data.has("plainly.account")).toBe(false);
    await world.during(ask.add());
    expect(lessons(tab)).toEqual(["one", "two"]);
  });
  it("adds the same work once when the first answer is lost", async () => {
    await hasLesson("ann", "one");
    const b = browser(), tab = await b.open();
    finish(tab, "two");
    const ask = as(await arrive(b, tab, "ann"), "ask");
    b.net.lose = () => "answer";
    await expect(world.during(ask.add())).rejects.toThrow("Nothing changed");
    b.net.lose = () => null;
    await world.during(ask.add());
    expect((await server.progress("ann"))!.marks["q-two"]).toHaveLength(1);
  });
  it("does not let what a guest deleted delete anything in the account", async () => {
    const { tab: far } = await hasLesson("ann", "one");
    write(far, "My notes in the account");
    await world.pass(70_000);
    const b = browser(), tab = await b.open();
    finish(tab, "three");
    write(tab, "gone soon");
    tab.code.dropDraft("l-q-four");
    tab.startOver();
    finish(tab, "two");
    const ask = as(await arrive(b, tab, "ann"), "ask");
    await world.during(ask.add());
    await world.pass(10_000);
    expect(await account("ann")).toEqual(["one", "two"]);
    expect((await server.progress("ann"))!.drafts["l-q-four"]?.text).toBe("My notes in the account");
  });
  it("does not lose a guest's older work to a “Start over” in the account", async () => {
    const b = browser(), tab = await b.open();
    finish(tab, "two");
    await world.pass(86_400_000);
    const { tab: far } = await hasLesson("ann", "one");
    far.startOver();
    await world.pass(10_000);
    finish(far, "three");
    await world.pass(10_000);
    const ask = as(await arrive(b, tab, "ann"), "ask");
    await world.during(ask.add());
    far.tell("online");
    await world.pass(10_000);
    for (const l of [lessons(tab), lessons(far), await account("ann")]) expect(l).toEqual(["three", "two"]);
  });
  it("joins without a question when the progress is of this account", async () => {
    const { b, tab } = await hasLesson("ann", "one");
    answers = [() => Response.json({ error: "signed-out" }, { status: 401 })];
    finish(tab, "two");
    await world.pass(5000);
    expect(tab.code.useAccount()?.kind).toBe("ended");
    expect(await arrive(b, tab, "ann")).toEqual({ kind: "done", moved: true });
    await world.pass(5000);
    expect(tab.code.useAccount()?.kind).toBe("saved");
    expect(await account("ann")).toEqual(["one", "two"]);
    // The same for a copy that stayed after a sign-out.
    await world.during(tab.code.signOut(true));
    finish(tab, "three");
    expect((await arrive(b, tab, "ann")).kind).toBe("done");
    expect(await account("ann")).toEqual(["one", "three", "two"]);
  });
  it("does not carry a “Start over” into the account that the reader made after leaving it", async () => {
    const { b, tab } = await hasLesson("ann", "one");
    await world.during(tab.code.signOut(true));
    tab.startOver();
    finish(tab, "two");
    await arrive(b, tab, "ann");
    await world.pass(10_000);
    expect(lessons(tab)).toEqual(["one", "two"]);
    expect(await account("ann")).toEqual(["one", "two"]);
  });
  it("never joins the progress of another account", async () => {
    await hasLesson("bob", "three");
    const { b, tab } = await hasLesson("ann", "one");
    await world.during(tab.code.signOut(true));
    const other = as(await arrive(b, tab, "bob"), "other");
    expect(other.unsent).toBe(true); // After a sign-out nobody knows it.
    expect(lessons(tab)).toEqual(["one"]);
    await world.during(other.useAccount());
    await world.pass(10_000);
    expect(lessons(tab)).toEqual(["three"]);
    expect(await account("bob")).toEqual(["three"]);
    expect(b.data.has("plainly.guest")).toBe(false);
  });
  it("never says that all of another account's progress is saved there when its session ended", async () => {
    const { b, tab } = await hasLesson("ann", "one");
    answers = [() => Response.json({ error: "signed-out" }, { status: 401 })];
    tab.tell("online");
    await world.pass(5000);
    expect(as(await arrive(b, tab, "bob"), "other").unsent).toBe(true);
  });
  it("gives one answer to two calls", async () => {
    const b = browser(), tab = await b.open();
    finish(tab, "one");
    b.cookie = `ann ${world.now}`;
    const both = await world.during(Promise.all([tab.code.arrive(), tab.code.arrive()]));
    expect(both).toEqual([{ kind: "done", moved: true }, { kind: "done", moved: true }]);
  });
});

describe("signing in", () => {
  it("goes to Google and comes back to the right page", async () => {
    const b = browser(), tab = await b.open();
    await world.during(tab.code.signIn("/lesson/one"));
    expect(tab.went).toBe("https://accounts.google.com/o");
    expect(b.sent[0]!.body).toEqual({ provider: "google", callbackURL: "/signed-in?to=%2Flesson%2Fone", errorCallbackURL: "/signed-in?to=%2Flesson%2Fone" });
  });
  it("says why it does not work", async () => {
    const b = browser(), tab = await b.open();
    answers = [down];
    await expect(world.during(tab.code.signIn("/"))).rejects.toThrow("The sign-in did not work. Nothing changed. Try again.");
    answers = [() => Response.json({ url: "https://other.example/" })];
    await expect(world.during(tab.code.signIn("/"))).rejects.toThrow("The sign-in did not work.");
    b.net.online = false;
    await expect(world.during(tab.code.signIn("/"))).rejects.toThrow("You are offline.");
    b.blocked = true;
    await expect(world.during(tab.code.signIn("/"))).rejects.toThrow("does not let this site save anything");
    expect(await world.during(tab.code.arrive())).toEqual({ kind: "failed" });
    expect(tab.went).toBeNull();
    const blocked = await b.open();
    finish(blocked, "one");
    expect(lessons(blocked)).toEqual(["one"]);
    expect(blocked.code.useAccount()).toBeNull();
  });
});

describe("signing out", () => {
  it("takes the progress out of every tab, and no tab writes it back", async () => {
    const { b, tab } = await hasLesson("ann", "one"), other = await b.open();
    await world.pass(5000);
    expect(await world.during(tab.code.flush())).toBe(true);
    // The other tab hears of it late, and its reader goes on for a moment.
    b.lag = 400;
    await world.during(tab.code.signOut(false), 10);
    expect(lessons(tab)).toEqual([]);
    finish(other, "two");
    write(other, "still typing");
    expect(b.data.has("plainly.v1")).toBe(false);
    await world.pass(2000);
    expect(other.reloads).toBe(1);
    expect(lessons(other)).toEqual([]);
    expect(other.code.useAccount()).toBeNull();
    other.hide();
    await world.pass(100_000);
    expect(await account("ann")).toEqual(["one"]);
    expect([...b.data.keys()].filter((k) => !/turn|held/.test(k))).toEqual([]);
  });
  it("waits for a request that runs, and its answer brings nothing back", async () => {
    const { b, tab } = await hasLesson("ann", "one"), { tab: far } = await hasLesson("bob", "two");
    void far;
    write(tab, "x");
    tab.tell("online");
    await world.pass(20);
    expect(await world.during(tab.code.signOut(false, true))).toBe(true);
    await world.pass(100_000);
    expect(lessons(tab)).toEqual([]);
    expect(b.data.has("plainly.v1")).toBe(false);
  });
  it("throws and changes nothing when the server can't be reached", async () => {
    const { b, tab } = await hasLesson("ann", "one");
    b.net.online = false;
    for (const work of [() => tab.code.signOut(false), () => tab.code.signOutEverywhere(), () => tab.code.deleteAccount(false)]) await expect(world.during<unknown>(work())).rejects.toThrow("can’t be reached");
    expect(lessons(tab)).toEqual(["one"]);
    expect(tab.code.hasAccount()).toBe(true);
  });
  it("says whether work is still waiting", async () => {
    const { b, tab } = await hasLesson("ann", "one");
    expect(tab.code.pending()).toBe(false);
    b.net.online = false;
    write(tab, "x");
    expect(tab.code.pending()).toBe(true);
    expect(await world.during(tab.code.flush())).toBe(false);
    b.net.online = true;
    expect(await world.during(tab.code.flush())).toBe(true);
    expect(tab.code.pending()).toBe(false);
    expect((await server.progress("ann"))!.drafts["l-q-four"]?.text).toBe("x");
  });
  it("on all devices ends the session on the other device, which keeps its progress", async () => {
    const { tab } = await hasLesson("ann", "one"), b = browser(), far = await b.open();
    await arrive(b, far, "ann");
    await world.during(tab.code.signOutEverywhere());
    expect(lessons(tab)).toEqual([]);
    far.tell("online");
    await world.pass(5000);
    expect(far.code.useAccount()?.kind).toBe("ended");
    expect(lessons(far)).toEqual(["one"]);
  });
  it("deletes the account, with or without the progress here", async () => {
    const { b, tab } = await hasLesson("ann", "one");
    await world.during(tab.code.deleteAccount(true));
    await world.pass(100_000);
    expect(await server.progress("ann")).toBeNull();
    expect(lessons(tab)).toEqual(["one"]);
    expect(b.data.has("plainly.owner")).toBe(false);
    expect(await arrive(b, tab, "bob")).toEqual({ kind: "done", moved: true });
    await world.during(tab.code.deleteAccount(false));
    expect(lessons(tab)).toEqual([]);
  });
  it("never deletes another account", async () => {
    await hasLesson("bob", "two");
    const { b, tab } = await hasLesson("ann", "one");
    b.cookie = `bob ${world.now}`;
    await expect(world.during(tab.code.deleteAccount(false))).rejects.toThrow("nothing was deleted now");
    expect(b.sent.at(-1)!.path).toBe(`/api/account?tag=${tab.code.current()!.tag}`);
    expect(await account("bob")).toEqual(["two"]);
    expect(await account("ann")).toEqual(["one"]);
    expect(lessons(tab)).toEqual(["one"]);
    expect(tab.code.useAccount()?.kind).toBe("ended");
  });
});
