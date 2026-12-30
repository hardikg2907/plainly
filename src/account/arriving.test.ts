import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { Browser, compile, serve, type Tab, World } from "./test-browser";

/* A sign-in that stops at a question: the session is there, and this browser has no account. */

let world: World, server: ReturnType<typeof serve>, online: boolean;
beforeAll(async () => { await compile(); }, 60_000);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.spyOn(console, "log").mockImplementation(() => {});
  world = new World((now) => vi.setSystemTime(now));
  server = serve(world);
  online = true;
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const browser = () => new Browser(world, { there: () => 50, back: () => 50, get online() { return online; }, lose: () => null, handle: (r) => server.api(r) });
const finish = (tab: Tab, id: string) => tab.code.finishLesson(id, `q-${id}`, { got: 3, text: `answer ${id}` }, 3);
const signIn = (b: Browser, sub: string) => { b.cookie = `${sub} ${world.now}`; };
const half = (b: Browser) => b.data.has("plainly.arriving");

/** Ann's account has progress, made on another computer. */
async function annElsewhere() {
  const b = browser();
  signIn(b, "ann");
  const tab = await b.open();
  await world.during(tab.code.arrive());
  finish(tab, "one");
  await world.pass(5000);
  tab.close();
}

it("asks, and Cancel signs out without a change to the progress here", async () => {
  await annElsewhere();
  const b = browser(), tab = await b.open();
  finish(tab, "two");
  const here = b.data.get("plainly.v1");
  signIn(b, "ann");
  expect((await world.during(tab.code.arrive())).kind).toBe("ask");
  expect(half(b)).toBe(true);
  expect([b.data.get("plainly.v1"), b.data.has("plainly.account")]).toEqual([here, false]);
  b.sent.length = 0;
  await world.during(tab.code.cancelSignIn());
  expect(b.sent.map((s) => s.path)).toEqual(["/api/auth/sign-out"]);
  expect([b.data.get("plainly.v1"), half(b)]).toEqual([here, false]);
});

it("keeps another person's progress and its owner after Cancel", async () => {
  await annElsewhere();
  const b = browser(), tab = await b.open();
  signIn(b, "bob");
  await world.during(tab.code.arrive());
  finish(tab, "two");
  await world.pass(5000);
  await world.during(tab.code.signOut(true));
  const here = b.data.get("plainly.v1"), owner = b.data.get("plainly.owner");
  signIn(b, "ann");
  expect((await world.during(tab.code.arrive())).kind).toBe("other");
  await world.during(tab.code.cancelSignIn());
  expect([b.data.get("plainly.v1"), b.data.get("plainly.owner"), half(b)]).toEqual([here, owner, false]);
});

it("forgets the mark when the question is answered", async () => {
  await annElsewhere();
  const b = browser(), tab = await b.open();
  finish(tab, "two");
  signIn(b, "ann");
  const found = await world.during(tab.code.arrive());
  if (found.kind !== "ask") throw new Error(found.kind);
  await world.during(found.add());
  expect(half(b)).toBe(false);
});

it("forgets the mark without a session, and keeps it when the server is not reached", async () => {
  const b = browser(), tab = await b.open();
  finish(tab, "two");
  const here = b.data.get("plainly.v1");
  online = false;
  expect((await world.during(tab.code.arrive())).kind).toBe("failed");
  expect(half(b)).toBe(true);
  await expect(world.during(tab.code.cancelSignIn())).rejects.toThrow("Nothing changed");
  expect(half(b)).toBe(true);
  online = true;
  expect((await world.during(tab.code.arrive())).kind).toBe("failed");
  expect([b.data.get("plainly.v1"), half(b)]).toEqual([here, false]);
});

it("forgets the mark at a sign-out", async () => {
  const b = browser(), tab = await b.open();
  signIn(b, "ann");
  await world.during(tab.code.arrive());
  expect(half(b)).toBe(false);
  b.data.set("plainly.arriving", "1");
  await world.during(tab.code.signOut(false));
  expect(half(b)).toBe(false);
});
