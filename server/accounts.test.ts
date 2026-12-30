import { describe, expect, it } from "vitest";
import type { Progress } from "../src/account/progress-data";
import { firestoreAccounts } from "./firestore";
import { memoryAccounts } from "./memory";
import { MOST_TEXT, type Account, type Accounts, type Gone } from "./types";

const account = (over: Partial<Account> = {}): Account => ({ tag: "t", version: 1, progress: { v: 1, activeDays: ["2026-01-02"], extra: "é" } as unknown as Progress, validFrom: 5, made: "2026-01-01", seen: "2026-01-02", writes: { day: "2026-01-02", n: 3 }, wrote: 1_700_000_000_123, ...over });
interface Kind { accounts: Accounts; copies(sub: string): Promise<(Account | null)[]> }
const names = () => `sub-${crypto.randomUUID()}`;
const gone = (over: Partial<Gone> = {}): Gone => ({ validFrom: 9, deleted: "2026-01-03", writes: { day: "2026-01-03", n: 4 }, ...over });

function behaves(make: () => Kind) {
  const mark = async (a: Accounts, sub: string) => (await a.read(sub))!.mark;
  const remove = async (a: Accounts, sub: string) => a.remove(sub, await mark(a, sub));
  it("reads what it wrote", async () => {
    const { accounts } = make(), sub = names();
    expect(await accounts.read(sub)).toBeNull();
    expect(await accounts.write(sub, account({ turn: 0 }), null)).toBe(true);
    expect((await accounts.read(sub))!.account).toEqual(account({ turn: 0 }));
  });
  it("writes only when the account did not change", async () => {
    const { accounts } = make(), sub = names();
    await accounts.write(sub, account(), null);
    expect(await accounts.write(sub, account(), null)).toBe(false);
    const old = await mark(accounts, sub);
    expect(await accounts.write(sub, account({ version: 2 }), old)).toBe(true);
    expect(await accounts.write(sub, account({ version: 3 }), old)).toBe(false);
    expect((await accounts.read(sub))!.account?.version).toBe(2);
  });
  it("lets one of two writes at the same time win", async () => {
    const { accounts } = make(), sub = names();
    await accounts.write(sub, account(), null);
    const old = await mark(accounts, sub);
    const results = await Promise.all([2, 3].map((version) => accounts.write(sub, account({ version }), old)));
    expect(results.filter(Boolean)).toHaveLength(1);
  });
  it("does not write to an account that is gone", async () => {
    const { accounts } = make(), sub = names();
    await accounts.write(sub, account(), null);
    const old = await mark(accounts, sub);
    expect(await remove(accounts, sub)).toBe(true);
    expect(await accounts.write(sub, account(), old)).toBe(false);
    expect(await accounts.read(sub)).toBeNull();
  });
  it("keeps copies, drops them, and removes them with the account", async () => {
    const { accounts, copies } = make(), sub = names();
    await accounts.write(sub, account(), null);
    await accounts.write(sub, account({ version: 2 }), await mark(accounts, sub), { slot: 1, account: account() });
    expect(await copies(sub)).toEqual([null, account(), null]);
    await accounts.write(sub, account({ version: 3 }), await mark(accounts, sub), "drop");
    expect(await copies(sub)).toEqual([null, null, null]);
    await accounts.write(sub, account({ version: 4 }), await mark(accounts, sub), { slot: 2, account: account() });
    // A copy of a write that lost must not stay.
    expect(await accounts.write(sub, account(), "2000-01-01T00:00:00.000001Z", { slot: 0, account: account() })).toBe(false);
    expect((await copies(sub))[0]).toBeNull();
    expect(await remove(accounts, sub)).toBe(true);
    expect(await copies(sub)).toEqual([null, null, null]);
  });
  it("removes only what did not change", async () => {
    const { accounts, copies } = make(), sub = names();
    await accounts.write(sub, account(), null);
    const old = await mark(accounts, sub);
    await accounts.write(sub, account({ version: 2 }), old, { slot: 0, account: account() });
    expect(await accounts.remove(sub, old)).toBe(false);
    expect(await accounts.forget(sub, gone(), old)).toBe(false);
    expect((await accounts.read(sub))!.account?.version).toBe(2);
    expect((await copies(sub))[0]).toEqual(account());
  });
  it("leaves only the little of a deletion in the place of an account", async () => {
    const { accounts, copies } = make(), sub = names();
    await accounts.write(sub, account(), null);
    await accounts.write(sub, account({ version: 2 }), await mark(accounts, sub), { slot: 0, account: account() });
    expect(await accounts.forget(sub, gone(), await mark(accounts, sub))).toBe(true);
    expect(await accounts.read(sub)).toEqual({ account: null, gone: gone(), mark: expect.any(String) });
    expect(await copies(sub)).toEqual([null, null, null]);
    // A new account takes its place only with its mark.
    expect(await accounts.write(sub, account(), null)).toBe(false);
    expect(await accounts.write(sub, account(), await mark(accounts, sub))).toBe(true);
    expect((await accounts.read(sub))!.account).toEqual(account());
    await remove(accounts, sub);
  });
  it("lists what is old, up to a number", async () => {
    const { accounts } = make(), old = [names(), names()], fresh = names(), left = names(), today = names();
    for (const sub of old) await accounts.write(sub, account({ seen: "1990-05-05" }), null);
    await accounts.write(fresh, account({ seen: "1991-01-01" }), null);
    for (const [sub, deleted] of [[left, "1995-01-01"], [today, "1995-01-02"]] as const) {
      await accounts.write(sub, account({ seen: "1990-01-01" }), null);
      await accounts.forget(sub, gone({ deleted }), await mark(accounts, sub));
    }
    const found = await accounts.unused("1991-01-01", "1995-01-02", 200);
    expect(found.map((x) => x.sub).sort()).toEqual([...old, left].sort());
    expect(await accounts.unused("1991-01-01", "1995-01-02", 1)).toHaveLength(1);
    for (const { sub, mark: seen } of found) expect(await accounts.remove(sub, seen)).toBe(true);
    expect(await accounts.read(left)).toBeNull();
    for (const sub of [fresh, today]) await remove(accounts, sub);
  });
}

describe("accounts in memory", () => behaves(() => {
  const accounts = memoryAccounts();
  return { accounts, copies: accounts.copies };
}));

// Start the Firestore emulator and set FIRESTORE_EMULATOR_HOST to run these.
const host = process.env.FIRESTORE_EMULATOR_HOST;
describe.skipIf(!host)("accounts in Firestore", () => {
  const store = () => ({ project: `plainly-test-${crypto.randomUUID().slice(0, 8)}`, token: async () => "owner", host });
  behaves(() => {
    const made = store(), accounts = firestoreAccounts(made);
    return {
      accounts,
      // A copy is read the same way as an account, under its own path.
      copies: (sub) => Promise.all([0, 1, 2].map(async (i) => (await accounts.read(`${sub}/copies/${i}`))?.account ?? null)),
    };
  });
  it("stores nothing else of a deleted account", async () => {
    const made = store(), accounts = firestoreAccounts(made), sub = names();
    await accounts.write(sub, account(), null);
    await accounts.forget(sub, gone(), (await accounts.read(sub))!.mark);
    const raw = await (await fetch(`http://${host}/v1/projects/${made.project}/databases/(default)/documents/accounts/${sub}`, { headers: { authorization: "Bearer owner" } })).json() as { fields: object };
    expect(Object.keys(raw.fields).sort()).toEqual(["deleted", "validFrom", "writes"]);
  });
  it("unpacks a record only up to the limit", async () => {
    const accounts = firestoreAccounts(store()), sub = names();
    await accounts.write(sub, account({ progress: { v: 1, big: "a".repeat(MOST_TEXT + 600_000) } as unknown as Progress }), null);
    await expect(accounts.read(sub)).rejects.toThrow(RangeError);
  });
  it("fails without showing what it sent", async () => {
    const accounts = firestoreAccounts({ ...store(), token: async () => "not-a-token" });
    await expect(accounts.write("private-sub", account(), null)).rejects.toThrow(/^Firestore write failed with \d+\.$/);
  });
});
