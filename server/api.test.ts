import { gzipSync } from "node:zlib";
import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Merge from "../src/account/merge-progress";
import { mergeProgress } from "../src/account/merge-progress";
import { empty, type Progress } from "../src/account/progress-data";
import { createApi } from "./api";
import { createAuth } from "./auth";
import { firestoreAccounts } from "./firestore";
import { memoryAccounts } from "./memory";
import { browser, KEYS, ORIGIN, standIn } from "./stand-in";
import type { Accounts } from "./types";

// Real, except where a test stands in for a fault in it.
vi.mock("../src/account/merge-progress", async (original) => {
  const real = await original<typeof Merge>();
  return { ...real, mergeProgress: vi.fn(real.mergeProgress) };
});

const START = Date.parse("2026-03-01T10:00:00Z"), MINUTE = 60_000, DAY = 86_400_000;
const google = standIn(), real = globalThis.fetch;
let memory = memoryAccounts();
let store: Accounts = memory;
const api = (cron?: string) => (r: Request) => createApi({ auth: createAuth(KEYS), accounts: store, origin: ORIGIN, cron })(r);
const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: START });
  google.person.sub = "111";
  memory = memoryAccounts();
  store = memory;
  vi.stubGlobal("fetch", google.fetch);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const signedIn = async (handle = api()) => {
  const b = browser(handle);
  await b.login();
  return b;
};
type Body = { tag: string; email: string; version: number; now: number; progress?: Progress; error?: string };
const read = async (answer: Response) => ({ status: answer.status, ...((answer.status === 204 ? {} : await answer.json()) as Body) });
const get = async (b: ReturnType<typeof browser>, v?: number) => read(await b.send("GET", `/api/progress${v === undefined ? "" : `?v=${v}`}`));
const tag = async () => (await memory.read(google.person.sub))?.account?.tag;
/** As the site sends it: with the tag of the account, once there is one. */
const post = async (b: ReturnType<typeof browser>, v: number, changes: Progress | null, base: Record<string, number> = {}) => read(await b.send("POST", "/api/progress", { body: { tag: await tag(), v, changes, base } }));
/** A finished lesson, changed now. */
const lesson = (id: string): Progress => ({ ...empty(), activeDays: ["2026-03-01"], lessons: { [id]: { step: "", done: "2026-03-01" } }, times: { [`lesson.${id}`]: Date.now() } });
const held = async (sub = "111") => {
  const found = await store.read(sub);
  if (!found?.account) throw new Error("No account.");
  return found;
};
const stored = async (sub = "111") => (await held(sub)).account;
const done = (p: Progress) => Object.keys(p.lessons).sort();

describe("reading and saving", () => {
  it("makes the account at the first read after a login", async () => {
    const b = await signedIn(), first = await get(b);
    expect(first).toMatchObject({ status: 200, email: google.person.email, version: 1, now: START });
    expect(first.tag).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.progress).toBeDefined();
    expect((await get(b, 1)).progress).toBeUndefined();
    expect(JSON.stringify(await stored())).not.toContain(google.person.email);
  });
  it("saves, and sends the progress only to a browser that lacks some", async () => {
    const a = await signedIn(), b = await signedIn();
    await get(a);
    const saved = await post(a, 1, lesson("l-a"));
    expect(saved).toMatchObject({ status: 200, version: 2 });
    expect(saved.progress).toBeUndefined();
    wait(MINUTE);
    const other = await post(b, 1, lesson("l-b"));
    expect(other.version).toBe(3);
    expect(done(other.progress!)).toEqual(["l-a", "l-b"]);
  });
  it("does not write when nothing changed", async () => {
    const b = await signedIn();
    await post(b, 0, lesson("l-a"));
    const before = await store.read("111");
    wait(MINUTE);
    expect((await post(b, 2, (await stored()).progress)).version).toBe(2);
    expect((await post(b, 2, null)).version).toBe(2);
    expect((await store.read("111"))!.mark).toBe(before!.mark);
  });
  it("notes a visit after a month, without a new version", async () => {
    const b = await signedIn();
    await get(b);
    wait(40 * DAY);
    expect((await get(b, 1)).version).toBe(1);
    expect((await stored()).seen).toBe("2026-04-10");
  });
  it("takes a time in the future as now", async () => {
    const b = await signedIn(), ahead = lesson("l-a");
    ahead.times["lesson.l-a"] = START + 100 * DAY;
    await post(b, 0, ahead);
    expect((await stored()).progress.times["lesson.l-a"]).toBe(START);
  });
  it("keeps the order of times from a clock that runs ahead", async () => {
    const b = await signedIn(), ahead = lesson("l-a"), at = START + 100 * DAY;
    ahead.cleared = { at, day: "2026-03-01", to: at + 5, texts: at };
    ahead.times = { "lesson.l-a": at + 5, "done.l-a.2026-03-01": at + 5, "day.2026-03-01": at + 5 };
    await post(b, 0, ahead);
    const { progress } = await stored();
    expect(progress.cleared).toMatchObject({ at: START - 1, to: START, texts: START - 1 });
    expect(done(progress)).toEqual(["l-a"]);
  });
  it("lets the reader take back an import that the account already has", async () => {
    const b = await signedIn();
    await post(b, 0, lesson("l-mine"));
    const before = (await stored()).progress;
    wait(MINUTE);
    const at = Date.now() - 10, file = lesson("l-file");
    file.cleared = { at, day: "2026-03-01", to: at + 1 };
    file.times = { "lesson.l-file": at + 1 };
    expect((await post(b, 2, file)).status).toBe(200);
    expect(done((await stored()).progress)).toEqual(["l-file"]);
    wait(MINUTE);
    expect((await post(b, 3, { ...before, undone: [at] })).status).toBe(200);
    expect(done((await stored()).progress)).toEqual(["l-mine"]);
  });
  it("keeps a top-level field that this code does not know", async () => {
    const b = await signedIn();
    await get(b);
    const { account, mark } = await held();
    await store.write("111", { ...account, progress: { ...account.progress, later: { kept: true } } as Progress }, mark);
    await post(b, 1, lesson("l-a"));
    expect((await stored()).progress).toMatchObject({ later: { kept: true } });
  });
});

describe("a request that is refused", () => {
  it("has no cookie", async () => {
    const b = browser(api());
    for (const [method, path, body] of [["GET", "/api/progress"], ["POST", "/api/progress", "{}"], ["POST", "/api/sign-out-everywhere"], ["DELETE", "/api/account"]] as const) {
      expect(await read(await b.send(method, path, { body })), path).toMatchObject({ status: 401, error: "signed-out" });
    }
  });
  it("has a wrong or missing origin", async () => {
    const b = await signedIn();
    for (const [method, path] of [["POST", "/api/progress"], ["POST", "/api/sign-out-everywhere"], ["DELETE", "/api/account"], ["POST", "/api/auth/sign-in/social"], ["POST", "/api/auth/sign-out"]] as const) {
      for (const origin of ["https://other.example", "", "null"]) expect(await read(await b.send(method, path, { headers: { origin } })), `${path} ${origin}`).toMatchObject({ status: 403, error: "origin" });
    }
    expect((await get(b)).status).toBe(200);
  });
  it("has a body of the wrong type", async () => {
    const b = await signedIn();
    for (const path of ["/api/progress", "/api/auth/sign-in/social"]) {
      expect(await read(await b.send("POST", path, { body: "a=1", headers: { "content-type": "application/x-www-form-urlencoded" } }))).toMatchObject({ status: 415, error: "type" });
    }
  });
  it("has a body that is too large, whatever its header says", async () => {
    const handle = api(), b = await signedIn(handle);
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({ pull: (c) => { sent += 100_000; c.enqueue(new Uint8Array(100_000).fill(32)); } });
    const request = new Request(`${ORIGIN}/api/progress`, { method: "POST", body: endless, duplex: "half", headers: { origin: ORIGIN, "content-type": "application/json", cookie: [...b.jar].map(([k, v]) => `${k}=${v}`).join("; ") } } as RequestInit);
    expect(request.headers.get("content-length")).toBeNull();
    expect(await read(await handle(request))).toMatchObject({ status: 413, error: "full" });
    expect(sent).toBeLessThan(2_500_000);
  });
  it("has bad data", async () => {
    const b = await signedIn();
    for (const body of ["{", "[1]", "null", "{}", JSON.stringify({ v: -1, changes: null }), JSON.stringify({ v: 1, changes: { v: 2 } }), JSON.stringify({ v: 1, changes: "x" }), JSON.stringify({ tag: 1, v: 1, changes: null })]) {
      expect(await read(await b.send("POST", "/api/progress", { body })), body).toMatchObject({ status: 422, error: "data" });
    }
  });
  it("comes to a record of a newer version", async () => {
    const b = await signedIn();
    await get(b);
    const { account, mark } = await held();
    const newer = { ...account, progress: { v: 2 } as unknown as Progress };
    await store.write("111", newer, mark);
    expect(await get(b)).toMatchObject({ status: 409, error: "old" });
    expect(await post(b, 1, lesson("l-a"))).toMatchObject({ status: 409, error: "old" });
    expect(await stored()).toEqual(newer);
  });
  it("would lose work", async () => {
    const b = await signedIn();
    await post(b, 0, lesson("l-a"));
    wait(MINUTE);
    // A fault in the merge: it gives back nothing.
    vi.mocked(mergeProgress).mockReturnValueOnce(empty());
    expect(await post(b, 2, lesson("l-b"))).toMatchObject({ status: 422, error: "data" });
    expect(done((await stored()).progress)).toEqual(["l-a"]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringMatching(/before lessons=1 .* after lessons=0 /));
  });
  it("makes the record too large", async () => {
    const b = await signedIn();
    await get(b);
    const { account, mark } = await held();
    const heavy = randomBytes(1_000_000).toString("base64");
    expect(gzipSync(heavy).length).toBeGreaterThan(900_000);
    await store.write("111", { ...account, progress: { ...account.progress, later: heavy } as Progress }, mark);
    expect(await post(b, 1, lesson("l-a"))).toMatchObject({ status: 413, error: "full" });
  });
  it("comes too soon after the last write, or too often in a day", async () => {
    const handle = api(), b = await signedIn(handle);
    await post(b, 0, lesson("l-a"));
    wait(1000);
    const soon = await b.send("POST", "/api/progress", { body: { tag: await tag(), v: 2, changes: lesson("l-b"), base: {} } });
    expect([soon.status, soon.headers.get("retry-after")]).toEqual([429, "2"]);
    wait(500);
    expect((await post(b, 2, lesson("l-b"))).status).toBe(200);
    const { account, mark } = await held();
    await store.write("111", { ...account, writes: { day: "2026-03-01", n: 2000 } }, mark);
    wait(MINUTE);
    const full = await b.send("POST", "/api/progress", { body: { tag: await tag(), v: 3, changes: lesson("l-c"), base: {} } });
    expect([full.status, Number(full.headers.get("retry-after"))]).toEqual([429, Math.ceil((Date.parse("2026-03-02") - Date.now()) / 1000)]);
    wait(DAY);
    expect((await post(b, 3, lesson("l-c"))).status).toBe(200);
  });
  it("is refused for the limits before anything is merged", async () => {
    const handle = api(), b = await signedIn(handle);
    await post(b, 0, lesson("l-a"));
    vi.mocked(mergeProgress).mockClear();
    wait(1000);
    // The changes are not even read, so bad ones get the same answer.
    for (const changes of [lesson("l-b"), { v: 2 } as unknown as Progress]) expect((await post(b, 2, changes)).status).toBe(429);
    const { account, mark } = await held();
    await store.write("111", { ...account, writes: { day: "2026-03-01", n: 2000 } }, mark);
    wait(MINUTE);
    expect((await post(b, 2, lesson("l-b"))).status).toBe(429);
    expect(mergeProgress).not.toHaveBeenCalled();
  });
  it("has no limit without changes", async () => {
    const b = await signedIn();
    await post(b, 0, lesson("l-a"));
    expect((await post(b, 2, null)).status).toBe(200);
    const { account, mark } = await held();
    await store.write("111", { ...account, writes: { day: "2026-03-01", n: 2000 } }, mark);
    expect((await post(b, 2, null)).status).toBe(200);
  });
  it("makes the record too large before packing, however small it packs", async () => {
    const b = await signedIn();
    await get(b);
    const fill = async (bytes: number) => {
      const { account, mark } = await held();
      await store.write("111", { ...account, progress: { ...account.progress, later: "a".repeat(bytes) } as Progress }, mark);
    };
    await fill(4_000_000);
    expect(await post(b, 1, lesson("l-a"))).toMatchObject({ status: 413, error: "full" });
    await fill(3_990_000);
    wait(MINUTE);
    expect((await post(b, 0, lesson("l-a"))).status).toBe(200);
    expect((await (await b.send("GET", "/api/progress")).arrayBuffer()).byteLength).toBeLessThan(4_500_000);
  });
  it("finds someone else writing three times in a row", async () => {
    const b = await signedIn();
    await get(b);
    let tries = 0;
    store = { ...memory, write: async () => { tries++; return false; } };
    expect(await post(b, 1, lesson("l-a"))).toMatchObject({ status: 429, error: "busy" });
    expect(tries).toBe(3);
  });
  it("finds the store down, and logs only the name of the error", async () => {
    const b = await signedIn();
    store = { ...memory, read: async () => { throw new TypeError(`private ${google.person.email}`); } };
    expect(await get(b)).toMatchObject({ status: 503, error: "down" });
    expect(vi.mocked(console.log).mock.lastCall![0]).toMatch(/^GET \/api\/progress 503 \d+ms TypeError$/);
  });
  it("asks for an address that is not there", async () => {
    const b = await signedIn();
    for (const [method, path] of [["GET", "/api"], ["GET", "/api/nothing"], ["PUT", "/api/progress"], ["GET", "/api/account"], ["POST", "/api/auth/update-user"], ["POST", "/api/auth/sign-up/email"], ["GET", "/api/auth/list-sessions"], ["GET", "/api/auth/get-session"], ["GET", "/api/auth/ok"], ["POST", "/api/auth/delete-user"], ["GET", "/api/auth/sign-in/social"]] as const) {
      const answer = await b.send(method, path, method === "POST" ? { body: { google: "222", name: "x" } } : {});
      expect(answer.headers.getSetCookie(), path).toEqual([]);
      expect(await read(answer), path).toMatchObject({ status: 404, error: "not-found" });
    }
  });
  it("names another site to return to after the login", async () => {
    const answer = await browser(api()).send("POST", "/api/auth/sign-in/social", { body: { callbackURL: "https://other.example" } });
    expect(await read(answer)).toMatchObject({ status: 403, error: "origin" });
  });
});

describe("the account that the browser believes it is in", () => {
  const sendAs = async (b: ReturnType<typeof browser>, tag: string | undefined) => read(await b.send("POST", "/api/progress", { body: { tag, v: 1, changes: lesson("l-a"), base: {} } }));
  it("must be the account of the session, or nothing is merged or written", async () => {
    const b = await signedIn();
    const mine = (await get(b)).tag, before = await store.read("111");
    wait(MINUTE);
    expect(await sendAs(b, "another")).toMatchObject({ status: 403, error: "account" });
    expect(await sendAs(b, undefined)).toMatchObject({ status: 422, error: "data" });
    expect(await store.read("111")).toEqual(before);
    expect((await sendAs(b, mine)).status).toBe(200);
  });
  it("can be missing only when this request makes the account", async () => {
    const b = await signedIn();
    expect(await sendAs(b, "another")).toMatchObject({ status: 403, error: "account" });
    expect(await store.read("111")).toBeNull();
    expect((await sendAs(b, undefined)).status).toBe(200);
  });
  it("is checked before a deletion", async () => {
    const b = await signedIn(), mine = (await get(b)).tag;
    expect(await read(await b.send("DELETE", "/api/account?tag=another"))).toMatchObject({ status: 403, error: "account" });
    expect(await store.read("111")).not.toBeNull();
    expect(b.jar.size).toBeGreaterThan(0);
    expect((await b.send("DELETE", `/api/account?tag=${mine}`)).status).toBe(204);
    expect(await store.read("111")).toMatchObject({ account: null });
  });
});

describe("what stays after a deletion", () => {
  const remove = async (b: ReturnType<typeof browser>, more = "") => read(await b.send("DELETE", `/api/account${more}`));
  it("is the time, the day and the count of writes", async () => {
    const b = await signedIn();
    await post(b, 0, lesson("l-a"));
    wait(MINUTE);
    expect((await remove(b)).status).toBe(204);
    expect(await store.read("111")).toEqual({ account: null, mark: expect.any(String), gone: { validFrom: Date.now(), deleted: "2026-03-01", writes: { day: "2026-03-01", n: 2 } } });
  });
  it("keeps out every session from before it, also one that is still new", async () => {
    const handle = api(), me = await signedIn(handle);
    await get(me);
    const copied = me.copy();
    wait(MINUTE);
    await me.send("POST", "/api/sign-out-everywhere");
    wait(MINUTE);
    await me.login();
    await get(me);
    await remove(me);
    wait(MINUTE);
    const before = await store.read("111");
    expect((await get(copied.copy())).status).toBe(410);
    // There is nothing to delete, and nothing changes.
    expect((await remove(copied.copy())).status).toBe(204);
    expect(await store.read("111")).toEqual(before);
    await me.login();
    expect(await get(me)).toMatchObject({ status: 200, version: 1 });
    expect((await stored()).writes.n).toBe(1);
    // The new account keeps out the sessions from before its own login.
    expect((await get(copied.copy())).status).toBe(401);
  });
  it("counts as no account for the tag", async () => {
    const b = await signedIn(), { tag } = await get(b);
    await remove(b.copy());
    wait(MINUTE);
    await b.login();
    const before = await store.read("111");
    expect(await read(await b.send("POST", "/api/progress", { body: { tag, v: 1, changes: null } }))).toMatchObject({ status: 403, error: "account" });
    expect(await remove(b, `?tag=${tag}`)).toMatchObject({ status: 403, error: "account" });
    expect(await read(await b.send("POST", `/api/sign-out-everywhere?tag=${tag}`))).toMatchObject({ status: 403, error: "account" });
    // Deleting nothing writes nothing.
    expect((await remove(b.copy())).status).toBe(204);
    expect(await store.read("111")).toEqual(before);
  });
  it("counts the deletions of a day in the daily limit", async () => {
    const handle = api(), b = await signedIn(handle);
    await get(b);
    const { account, mark } = await held();
    await store.write("111", { ...account, writes: { day: "2026-03-01", n: 1998 } }, mark);
    const statuses: number[] = [];
    for (let i = 0; i < 3; i++) {
      wait(1000);
      await b.login();
      await get(b);
      statuses.push((await remove(b.copy())).status);
    }
    expect(statuses).toEqual([204, 204, 429]);
    wait(DAY);
    await b.login();
    expect((await remove(b)).status).toBe(204);
  });
});

describe("sign out on all devices with a tag", () => {
  it("is refused for a wrong one, and nothing changes", async () => {
    const b = await signedIn(), { tag } = await get(b), before = await store.read("111");
    wait(MINUTE);
    expect(await read(await b.send("POST", "/api/sign-out-everywhere?tag=another"))).toMatchObject({ status: 403, error: "account" });
    expect(b.jar.size).toBeGreaterThan(0);
    expect(await store.read("111")).toEqual(before);
    expect((await b.send("POST", `/api/sign-out-everywhere?tag=${tag}`)).status).toBe(204);
    expect((await stored()).validFrom).toBe(Date.now());
  });
});

describe("ending sessions and accounts", () => {
  it("signs out this browser only", async () => {
    const handle = api(), a = await signedIn(handle), b = await signedIn(handle);
    await get(a);
    expect((await a.send("POST", "/api/auth/sign-out", { body: {} })).status).toBe(200);
    expect((await get(a)).status).toBe(401);
    expect((await get(b)).status).toBe(200);
  });
  it("signs out on all devices, and clears the cookies of an old session", async () => {
    const handle = api(), a = await signedIn(handle), b = await signedIn(handle);
    await get(a);
    const copied = a.copy();
    wait(MINUTE);
    expect((await a.send("POST", "/api/sign-out-everywhere")).status).toBe(204);
    expect(a.jar.size).toBe(0);
    for (const old of [b, copied]) {
      expect((await get(old)).status).toBe(401);
      expect(old.jar.size).toBe(0);
    }
    wait(MINUTE);
    await a.login();
    expect((await get(a)).status).toBe(200);
  });
  it("deletes the account and its copies, and does not make it again for an old session", async () => {
    const handle = api(), a = await signedIn(handle), b = await signedIn(handle);
    await post(a, 0, lesson("l-a"));
    wait(DAY);
    await post(a, 2, lesson("l-b"));
    expect((await memory.copies("111")).filter(Boolean)).toHaveLength(1);
    expect((await a.send("DELETE", "/api/account")).status).toBe(204);
    expect(a.jar.size).toBe(0);
    expect(await store.read("111")).toMatchObject({ account: null });
    expect((await memory.copies("111")).filter(Boolean)).toHaveLength(0);
    const again = b.copy(), third = b.copy(), before = await store.read("111");
    expect(await post(b, 3, lesson("l-c"))).toMatchObject({ status: 410, error: "gone" });
    expect(b.jar.size).toBe(0);
    expect(await read(await third.send("POST", "/api/sign-out-everywhere"))).toMatchObject({ status: 410, error: "gone" });
    // The answer to the first deletion can be lost, so a second one says the same.
    expect((await read(await again.send("DELETE", "/api/account"))).status).toBe(204);
    expect(again.jar.size).toBe(0);
    expect(await store.read("111")).toEqual(before);
  });
  it("keeps a session from before a deletion out of the new account", async () => {
    const handle = api(), old = await signedIn(handle);
    await get(old);
    wait(DAY);
    const a = await signedIn(handle);
    await a.send("DELETE", "/api/account");
    wait(MINUTE);
    await a.login();
    await get(a);
    expect((await post(old, 1, lesson("l-a"))).status).toBe(401);
    expect(done((await stored()).progress)).toEqual([]);
  });
  it("makes no account for a first request ten minutes after the login", async () => {
    const b = await signedIn();
    wait(10 * MINUTE);
    expect((await get(b)).status).toBe(410);
    expect(await store.read("111")).toBeNull();
  });
});

describe("copies", () => {
  it("keeps the state before the first write of a day, in three places in turn", async () => {
    const b = await signedIn();
    await post(b, 0, lesson("l-0"));
    for (let day = 1; day <= 4; day++) {
      wait(DAY);
      await post(b, 0, lesson(`l-${day}`));
      wait(MINUTE);
      await post(b, 0, lesson(`l-${day}b`));
    }
    const copies = await memory.copies("111");
    // Days 4, 2 and 3: the fourth day took the place of the first.
    expect(copies.map((c) => done(c!.progress).length)).toEqual([7, 3, 5]);
  });
  it("drops the copies after a newer start over", async () => {
    const b = await signedIn();
    await post(b, 0, lesson("l-a"));
    wait(DAY);
    await post(b, 0, lesson("l-b"));
    wait(DAY);
    const over = { ...empty(), cleared: { at: Date.now(), day: "2026-03-03" } };
    expect((await post(b, 0, over)).status).toBe(200);
    expect(done((await stored()).progress)).toEqual([]);
    expect((await memory.copies("111")).filter(Boolean)).toHaveLength(0);
  });
});

describe("two writes at the same time", () => {
  const both = async (inner: Accounts) => {
    const handle = api(), a = await signedIn(handle), b = await signedIn(handle);
    const { tag } = await get(a);
    store = together(inner);
    const send = async (from: ReturnType<typeof browser>, changes: Progress) => read(await from.send("POST", "/api/progress", { body: { tag, v: 1, changes, base: {} } }));
    const answers = await Promise.all([send(a, lesson("l-a")), send(b, lesson("l-b"))]);
    expect(answers.map((x) => x.status)).toEqual([200, 200]);
    expect(done((await stored()).progress)).toEqual(["l-a", "l-b"]);
  };
  /** Holds back the first two reads until both are there, so that both writes start from the same record. */
  const together = (inner: Accounts): Accounts => {
    let waiting: (() => void)[] | null = [];
    return {
      ...inner,
      async read(sub) {
        const found = await inner.read(sub);
        if (waiting && found) await new Promise<void>((go) => { waiting!.push(go); if (waiting!.length === 2) { waiting!.forEach((f) => f()); waiting = null; } });
        return found;
      },
    };
  };
  it("both stay in memory", () => both(memory));
  it.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)("both stay in Firestore", async () => {
    // Kept before the stand-in for Google takes its place.
    store = firestoreAccounts({ project: `plainly-test-${crypto.randomUUID().slice(0, 8)}`, token: async () => "owner", host: process.env.FIRESTORE_EMULATOR_HOST, fetch: real });
    await both(store);
  });
});

describe("the daily clean-up", () => {
  const ask = (handle: (r: Request) => Promise<Response>, authorization?: string) => handle(new Request(`${ORIGIN}/api/clean-up`, authorization ? { headers: { authorization } } : {}));
  it("is not there without its secret", async () => {
    expect((await ask(api(), "Bearer undefined")).status).toBe(404);
    expect((await ask(api("cron-secret"))).status).toBe(404);
    expect((await ask(api("cron-secret"), "Bearer wrong")).status).toBe(404);
  });
  it("deletes only the accounts that nobody used for three years", async () => {
    const b = await signedIn();
    await get(b);
    google.person.sub = "222";
    wait(400 * DAY);
    await get(await signedIn());
    wait(3 * 365 * DAY - 200 * DAY);
    expect(await read(await ask(api("cron-secret"), "Bearer cron-secret"))).toMatchObject({ status: 200, removed: 1 });
    expect([await store.read("111"), !!(await store.read("222"))]).toEqual([null, true]);
  });
  const clean = async () => (await read(await ask(api("cron-secret"), "Bearer cron-secret"))) as { removed?: number };
  it("leaves an account that was used after the list was made", async () => {
    const b = await signedIn();
    await get(b);
    wait(4 * 365 * DAY);
    store = {
      ...memory,
      async unused(...args) {
        const found = await memory.unused(...args);
        const { account, mark } = await held();
        await memory.write("111", { ...account, seen: "2030-01-01" }, mark);
        return found;
      },
    };
    expect(await clean()).toMatchObject({ removed: 0 });
    expect((await stored()).seen).toBe("2030-01-01");
  });
  it("removes what stays of a deletion from an earlier day, never within ten minutes", async () => {
    vi.setSystemTime(Date.parse("2026-03-01T23:59:00Z"));
    const b = await signedIn();
    await get(b);
    await b.send("DELETE", "/api/account");
    for (const later of ["2026-03-01T23:59:30Z", "2026-03-02T00:05:00Z"]) {
      vi.setSystemTime(Date.parse(later));
      expect(await clean()).toMatchObject({ removed: 0 });
    }
    vi.setSystemTime(Date.parse("2026-03-02T00:10:00Z"));
    expect(await clean()).toMatchObject({ removed: 1 });
    expect(await store.read("111")).toBeNull();
  });
});
