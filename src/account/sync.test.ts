import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { empty } from "./progress-data";
import { Browser, compile, type Net, serve, type Tab, World } from "./test-browser";

let world: World, server: ReturnType<typeof serve>;
/** Answers for the next requests, before the real server gets one. */
let answers: (() => Response)[];

beforeAll(async () => { await compile(); }, 60_000);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  world = new World((now) => vi.setSystemTime(now));
  server = serve(world);
  answers = [];
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const net = (over: Partial<Net> = {}): Net => ({ there: () => 50, back: () => 50, online: true, lose: () => null, handle: async (r) => answers.shift()?.() ?? server.api(r), ...over });
const says = (status: number, error: string, headers?: HeadersInit) => () => Response.json({ error }, { status, headers });
const browser = (over?: Partial<Net>) => new Browser(world, net(over));
/** A browser that is signed in, with one open tab. */
async function signedIn(sub = "ann", over?: Partial<Net>) {
  const b = browser(over);
  b.cookie = `${sub} ${world.now}`;
  const tab = await b.open();
  expect(await world.during(tab.code.arrive())).toEqual({ kind: "done", moved: false });
  await world.pass(3000);
  b.sent.length = 0;
  return { b, tab };
}
const write = (tab: Tab, text: string, key = "l-q-one") => tab.code.saveDraft(key, { day: "2026-12-30", stage: "write", text, set: 0, picks: [], at: 0 });
const finish = (tab: Tab, id = "one") => tab.code.finishLesson(id, `q-${id}`, { got: 3, text: `answer ${id}` }, 3);
const methods = (b: Browser) => b.sent.map((s) => s.method).join(" ");
const kind = (tab: Tab) => tab.code.useAccount()?.kind ?? null;
const account = (sub = "ann") => server.progress(sub);

describe("without an account", () => {
  it("sends nothing, whatever the reader does", async () => {
    const b = browser(), tab = await b.open();
    finish(tab);
    tab.hide(); tab.hide(false);
    tab.tell("online");
    await world.pass(3_600_000);
    expect(b.sent).toEqual([]);
    expect(kind(tab)).toBeNull();
    expect([...b.data.keys()]).toEqual(["plainly.v1"]);
  });
});

describe("when it sends", () => {
  it("asks for news when a page opens, and sends what waits", async () => {
    const { b, tab } = await signedIn();
    tab.close();
    const next = await b.open();
    await world.pass(3000);
    expect(methods(b)).toBe("GET");
    write(next, "Late");
    next.closed = true; // The browser stopped before anything could go.
    b.sent.length = 0;
    await b.open();
    await world.pass(5000);
    // First the clock of the server, because a wrong one here would give the answers other times.
    expect(methods(b)).toBe("GET POST");
    expect((await account())!.drafts["l-q-one"]?.text).toBe("Late");
  });
  it("waits five seconds after the last change, and sends once a minute while changes go on", async () => {
    const { b, tab } = await signedIn();
    await world.pass(60_000);
    write(tab, "a");
    await world.pass(3000);
    write(tab, "ab");
    await world.pass(4900);
    expect(b.sent).toHaveLength(0);
    expect(kind(tab)).toBe("saving");
    await world.pass(300);
    expect(methods(b)).toBe("POST");
    expect(kind(tab)).toBe("saved");
    b.sent.length = 0;
    for (let i = 0; i < 180; i++) { write(tab, "ab" + "c".repeat(i)); await world.pass(1000); }
    expect(b.sent.length).toBeGreaterThanOrEqual(2);
    expect(b.sent.length).toBeLessThanOrEqual(4);
    for (const [i, s] of b.sent.slice(1).entries()) expect(s.at - b.sent[i]!.at).toBeGreaterThanOrEqual(60_000);
  });
  it("sends at once when something is finished", async () => {
    const { b, tab } = await signedIn();
    for (const work of [() => finish(tab), () => tab.code.finishDrill("d"), () => tab.code.finishRound("one", [0, 1, 2], 2), () => tab.code.finishCheck("q-one", 3, 3, "again")]) {
      if (work.toString().includes("finishCheck")) tab.code.replaceAll({ ...tab.code.get(), due: { "q-one": { day: "2026-12-01", gap: 0 } } });
      b.sent.length = 0;
      work();
      await world.pass(2200);
      expect(methods(b), work.toString()).toBe("POST");
      expect(kind(tab)).toBe("saved");
    }
  });
  it("sends only what is new", async () => {
    const { b, tab } = await signedIn();
    finish(tab);
    await world.pass(3000);
    finish(tab, "two");
    await world.pass(3000);
    expect(Object.keys(b.sent.at(-1)!.body!.changes.lessons)).toEqual(["two"]);
    await world.pass(600_000);
    expect(methods(b)).toBe("POST POST");
  });
  it("sends when the page goes to the back, small enough to outlive it", async () => {
    const { b, tab } = await signedIn();
    write(tab, "short");
    tab.close();
    await world.pass(1000);
    expect(b.sent).toMatchObject([{ method: "POST", keepalive: true }]);
    expect((await account())!.drafts["l-q-one"]?.text).toBe("short");
    const { b: large, tab: other } = await signedIn("bob");
    for (let i = 0; i < 20; i++) write(other, "é".repeat(2000), `l-${i}`);
    other.hide();
    expect(large.sent).toMatchObject([{ method: "POST", keepalive: false }]);
  });
  it("asks for news when the page comes back after five minutes, and when the browser is online again", async () => {
    const { b, tab } = await signedIn();
    tab.hide(); await world.pass(60_000); tab.hide(false); await world.pass(1000);
    expect(b.sent).toHaveLength(0);
    tab.hide(); await world.pass(300_000); tab.hide(false); await world.pass(1000);
    expect(methods(b)).toBe("GET");
    await world.pass(5000);
    tab.tell("online"); await world.pass(1000);
    expect(methods(b)).toBe("GET GET");
  });
  it("lets one tab send for all", async () => {
    const { b, tab } = await signedIn(), other = await b.open();
    await world.pass(5000);
    b.sent.length = 0;
    finish(tab);
    await world.pass(120_000);
    expect(methods(b)).toBe("POST");
    expect([kind(tab), kind(other)]).toEqual(["saved", "saved"]);
  });
  it("works without the lock of the browser", async () => {
    const b = browser();
    b.locks = false;
    b.cookie = `ann ${world.now}`;
    const tab = await b.open();
    await world.during(tab.code.arrive());
    finish(tab);
    await world.pass(5000);
    expect((await account())!.lessons.one?.done).toBeTruthy();
  });
});

describe("after a failure", () => {
  it("waits 10 seconds, 1 minute and 10 minutes, and says it", async () => {
    const { b, tab } = await signedIn();
    answers = [1, 2, 3, 4].map(() => says(503, "down"));
    finish(tab);
    await world.pass(1000);
    expect(kind(tab)).toBe("down");
    await world.pass(1_300_000);
    const gaps = b.sent.map((s, i) => Math.round((s.at - (b.sent[i - 1]?.at ?? s.at)) / 1000));
    expect(gaps).toEqual([0, 10, 60, 600, 600]);
    expect(kind(tab)).toBe("saved");
  });
  it("respects Retry-After, also when something is finished or the page closes", async () => {
    const { b, tab } = await signedIn();
    answers = [says(429, "busy", { "retry-after": "300" })];
    finish(tab);
    await world.pass(1000);
    expect(kind(tab)).toBe("down");
    finish(tab, "two");
    tab.hide(); tab.hide(false);
    await world.pass(290_000);
    expect(b.sent).toHaveLength(1);
    await world.pass(20_000);
    expect(b.sent).toHaveLength(2);
    expect(Object.keys((await account())!.lessons)).toEqual(["one", "two"]);
  });
  it("does not try again behind another page", async () => {
    const { b, tab } = await signedIn();
    answers = [says(503, "down")];
    write(tab, "x");
    tab.hide();
    await world.pass(3_600_000);
    expect(b.sent).toHaveLength(1);
    tab.hide(false);
    await world.pass(1000);
    expect(kind(tab)).toBe("saved");
  });
  it("keeps everything while the browser is offline", async () => {
    const { b, tab } = await signedIn();
    b.net.online = false;
    finish(tab);
    await world.pass(5000);
    expect(kind(tab)).toBe("offline");
    write(tab, "on the train");
    b.net.online = true;
    tab.tell("online");
    await world.pass(5000);
    expect(kind(tab)).toBe("saved");
    expect((await account())!.drafts["l-q-one"]?.text).toBe("on the train");
  });
  it("sends again after a lost answer, and nothing counts twice", async () => {
    let lost: "answer" | null = null;
    const { tab } = await signedIn("ann", { lose: () => lost });
    lost = "answer";
    finish(tab);
    await world.pass(5000);
    lost = null;
    await world.pass(20_000);
    expect((await account())!.marks["q-one"]).toHaveLength(1);
    expect(tab.code.get().marks["q-one"]).toHaveLength(1);
  });
  it("stops when the session ended, and keeps the progress and its owner", async () => {
    const { b, tab } = await signedIn();
    answers = [says(401, "signed-out")];
    finish(tab);
    await world.pass(600_000);
    expect(b.sent).toHaveLength(1);
    expect(kind(tab)).toBe("ended");
    expect(tab.code.useAccount()?.email).toBe("ann@example.com");
    expect(tab.code.hasAccount()).toBe(false);
    expect(tab.code.pending()).toBe(true);
    expect(b.data.has("plainly.owner")).toBe(true);
    expect(tab.code.get().lessons.one?.done).toBeTruthy();
    // It also holds after a reload.
    const next = await b.open();
    await world.pass(60_000);
    expect(kind(next)).toBe("ended");
    expect(b.sent).toHaveLength(1);
  });
  it("stops for an old page until it loads again, and for a full account until a change", async () => {
    const { b, tab } = await signedIn();
    answers = [says(413, "full")];
    write(tab, "x");
    await world.pass(600_000);
    expect(b.sent).toHaveLength(1);
    expect(kind(tab)).toBe("full");
    write(tab, "xy");
    await world.pass(10_000);
    expect(kind(tab)).toBe("saved");
    answers = [says(409, "old")];
    write(tab, "xyz");
    await world.pass(100_000);
    write(tab, "xyzz");
    await world.pass(600_000);
    expect(b.sent).toHaveLength(3);
    expect(kind(tab)).toBe("old");
    tab.reload();
    await world.pass(5000);
    expect(kind(tab)).toBe("saved");
  });
  it("waits long after the server refused the data", async () => {
    const { b, tab } = await signedIn();
    answers = [says(422, "data")];
    finish(tab);
    await world.pass(3_500_000);
    expect(b.sent).toHaveLength(1);
    expect(kind(tab)).toBe("down");
    await world.pass(200_000);
    expect(b.sent).toHaveLength(2);
  });
  it("never puts another account's answer into this progress", async () => {
    const { b, tab } = await signedIn();
    const { tab: other } = await signedIn("bob");
    finish(other, "three");
    await world.pass(5000);
    b.cookie = `bob ${world.now}`;
    tab.tell("online");
    await world.pass(5000);
    expect(tab.code.get().lessons).toEqual({});
    expect(kind(tab)).toBe("ended");
  });
  it("never brings its work into another account", async () => {
    await signedIn("bob");
    const { b, tab } = await signedIn(), { tag } = tab.code.current()!;
    b.cookie = `bob ${world.now}`;
    finish(tab);
    await world.pass(600_000);
    expect(b.sent).toMatchObject([{ method: "POST", body: { tag } }]);
    expect((await account("bob"))!.lessons).toEqual({});
    expect(kind(tab)).toBe("ended");
    expect(tab.code.pending()).toBe(true);
    expect(tab.code.get().lessons.one?.done).toBeTruthy();
  });
  it("only waits when the server refuses the address of the page", async () => {
    const { tab } = await signedIn();
    answers = [says(403, "origin")];
    finish(tab);
    await world.pass(5000);
    expect(kind(tab)).toBe("down");
  });
});

describe("start over", () => {
  it("is not sent before the undo ends, also when a request runs", async () => {
    const { b, tab } = await signedIn();
    finish(tab);
    await world.pass(5000);
    write(tab, "more");
    await world.pass(60_000);
    write(tab, "more and more");
    tab.tell("online");
    await world.pass(60); // The request is on its way now.
    expect(b.sent.at(-1)!.at).toBe(world.now - 10);
    const before = tab.code.get(), n = b.sent.length;
    tab.startOver();
    await world.pass(9000);
    expect(b.sent).toHaveLength(n);
    expect((await account())!.lessons.one?.done).toBeTruthy();
    tab.undo(before);
    await world.pass(120_000);
    expect(tab.code.get().drafts["l-q-one"]?.text).toBe("more and more");
    expect((await account())!.lessons.one?.done).toBeTruthy();
    expect((await account())!.drafts["l-q-one"]?.text).toBe("more and more");
    expect(kind(tab)).toBe("saved");
  });
  it("goes to the account and to the other devices after that time", async () => {
    const { tab } = await signedIn(), { tab: other } = await signedIn();
    finish(tab);
    await world.pass(5000);
    other.tell("online");
    await world.pass(5000);
    expect(other.code.get().lessons.one?.done).toBeTruthy();
    tab.startOver();
    await world.pass(15_000);
    expect((await account())!.lessons).toEqual({});
    finish(other, "two");
    await world.pass(5000);
    expect(Object.keys(other.code.get().lessons)).toEqual(["two"]);
    expect(Object.keys((await account())!.lessons)).toEqual(["two"]);
  });
  it("waits in every tab, and also when the page closes", async () => {
    const { b, tab } = await signedIn(), other = await b.open();
    finish(tab);
    await world.pass(5000);
    tab.startOver();
    tab.close();
    await world.pass(10);
    write(other, "new");
    other.tell("online");
    await world.pass(9000);
    expect((await account())!.lessons.one?.done).toBeTruthy();
    await world.pass(10_000);
    expect((await account())!.lessons).toEqual({});
    expect((await account())!.drafts["l-q-one"]?.text).toBe("new");
  });
  it("can still be undone when the account knows it already", async () => {
    const { tab } = await signedIn(), { tab: other } = await signedIn();
    finish(tab);
    await world.pass(5000);
    const before = tab.code.get();
    tab.startOver();
    await world.pass(30_000);
    other.tell("online");
    await world.pass(5000);
    expect((await account())!.lessons).toEqual({});
    tab.undo(before);
    await world.pass(120_000);
    other.tell("online");
    await world.pass(5000);
    for (const p of [tab.code.get(), other.code.get(), (await account())!]) expect(p.marks["q-one"]).toHaveLength(1);
  });
});

describe("two devices", () => {
  it("both keep what each one did, and both texts when they wrote in the same box", async () => {
    const { b, tab } = await signedIn(), { b: far, tab: other } = await signedIn();
    b.net.online = far.net.online = false;
    finish(tab, "one"); finish(other, "two");
    write(tab, "I think it is the index.", "l-q-three");
    await world.pass(1000);
    write(other, "The model does not know the date.", "l-q-three");
    await world.pass(1000);
    b.net.online = far.net.online = true;
    for (const t of [tab, other, tab]) { t.tell("online"); await world.pass(5000); }
    for (const p of [tab.code.view(), other.code.view()]) {
      expect(Object.keys(p.lessons).sort()).toEqual(["one", "two"]);
      expect(p.drafts["l-q-three"]?.text).toBe("The model does not know the date.");
      expect(p.kept["draft.l-q-three"]?.map((k) => k.text)).toEqual(["I think it is the index."]);
    }
  });
  it("keep a text that was written while the answer with another text was on its way", async () => {
    for (const early of [true, false]) {
      server = serve(world);
      const { tab } = await signedIn(), { tab: other } = await signedIn();
      write(tab, "Start");
      await world.pass(70_000);
      other.tell("online");
      await world.pass(5000);
      write(other, "Another way to say it");
      other.tell("online");
      if (early) write(tab, "My own words, quite different");
      await world.pass(5000);
      tab.tell("online");
      await world.pass(75); // The answer is on its way.
      if (!early) write(tab, "My own words, quite different");
      await world.pass(130_000);
      other.tell("online");
      await world.pass(5000);
      for (const p of [tab.code.view(), other.code.view(), (await account())!]) {
        const texts = [p.drafts["l-q-one"]!.text, ...(p.kept["draft.l-q-one"] ?? []).map((k) => k.text)];
        expect(texts, String(early)).toEqual(expect.arrayContaining(["Another way to say it", "My own words, quite different"]));
      }
    }
  });
  it("keep what was written while a slow request for news was on its way", async () => {
    for (const box of ["l-q-one", "l-q-two"]) {
      server = serve(world);
      const { b, tab } = await signedIn(), { tab: other } = await signedIn();
      b.net.there = () => 8000;
      tab.tell("online");
      await world.pass(1000);
      write(tab, "Mine, in a hurry");
      await world.pass(1000);
      write(other, "From the other device", box);
      other.hide(); other.hide(false);
      await world.pass(10_000);
      b.net.there = () => 50;
      await world.pass(130_000);
      const p = (await account())!, texts = Object.values(p.drafts).map((d) => d.text).concat(Object.values(p.kept).flat().map((k) => k.text));
      expect(texts, box).toEqual(expect.arrayContaining(["Mine, in a hurry", "From the other device"]));
    }
  });
  it("does not celebrate here what happened there", async () => {
    const { tab } = await signedIn(), { tab: other } = await signedIn();
    finish(other);
    await world.pass(5000);
    tab.tell("online");
    await world.pass(5000);
    expect(tab.code.get().lessons.one?.done).toBeTruthy();
    expect(tab.code.isEarned()).toBe(false);
    expect(tab.code.readSeen()).toEqual({ finished: 1, remembered: 0, lessons: ["one"] });
    expect(tab.code.freshLesson(tab.code.get(), tab.code.readSeen())).toBeUndefined();
    // The own lesson of the next day is news.
    await world.pass(86_400_000);
    finish(tab, "two");
    expect(tab.code.isEarned()).toBe(true);
    expect(tab.code.freshLesson(tab.code.get(), tab.code.readSeen())?.id).toBe("two");
  });
});

describe("a wrong clock", () => {
  it("is corrected before anything is sent, and no answer counts twice", async () => {
    const b = browser();
    b.skew = 86_400_000;
    const tab = await b.open(), second = await b.open();
    finish(tab); finish(tab); write(tab, "from tomorrow");
    await world.pass(100);
    b.cookie = `ann ${world.now}`;
    expect(await world.during(tab.code.arrive())).toEqual({ kind: "done", moved: true });
    await world.pass(120_000);
    const there = (await account())!;
    expect(there.marks["q-one"]).toHaveLength(2);
    for (const t of Object.values(there.times)) expect(t).toBeLessThanOrEqual(world.now);
    for (const p of [tab.code.view(), second.code.view()]) expect(p.marks).toEqual(there.marks);
    const { tab: other } = await signedIn();
    write(other, "later, and right");
    await world.pass(70_000);
    tab.tell("online");
    await world.pass(5000);
    expect(tab.code.get().drafts["l-q-one"]?.text).toBe("later, and right");
  });
  it("that changes while the page is open is seen too", async () => {
    const { b, tab } = await signedIn(), second = await b.open();
    await world.pass(3000);
    b.skew = 86_400_000;
    finish(tab);
    await world.pass(10_000);
    expect(second.reloads).toBe(1);
    expect(second.code.view().marks).toEqual((await account())!.marks);
    const there = (await account())!;
    expect(there.marks["q-one"]).toHaveLength(1);
    expect(tab.code.view().marks).toEqual(there.marks);
    expect(there.marks["q-one"]![0]!.at).toBeLessThanOrEqual(world.now);
  });
  it("does not send an answer before its time has come", async () => {
    const { b, tab } = await signedIn();
    b.net.there = () => 0;
    // Each change is later than the one before it, so many at once run ahead of the clock.
    for (let i = 0; i < 300; i++) write(tab, `${i}`);
    finish(tab);
    await world.pass(130_000);
    expect((await account())!.marks).toEqual(tab.code.view().marks);
    expect(tab.code.get().marks["q-one"]).toHaveLength(1);
  });
  it("gives each time a place before now, in the same order", async () => {
    const { tab } = await signedIn(), p = empty();
    const mark = (at: number) => ({ day: "2026-12-30", got: 1, of: 3, kind: "cold" as const, text: "", at });
    const fixed = tab.code.inPast({ ...p, times: { "draft.a": 99, "draft.b": 500, "draft.c": 700 }, marks: { q: [mark(100), mark(500), mark(600)] } }, 100);
    expect(fixed.marks.q!.map((m) => m.at)).toEqual([100, 96, 97]);
    expect(fixed.times).toEqual({ "draft.a": 99, "draft.b": 96, "draft.c": 98 });
  });
});
