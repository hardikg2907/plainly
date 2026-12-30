import { SLOTS, type Account, type Accounts, type Gone } from "./types";

/** Accounts that live as long as the process. It stores text, as the real store does, so no caller can share an object with it. */
export function memoryAccounts(): Accounts & { copies(sub: string): Promise<(Account | null)[]> } {
  const all = new Map<string, { text: string; mark: number; copies: (string | null)[] }>();
  let marks = 0;
  const same = (sub: string, mark: string) => String(all.get(sub)?.mark) === mark;
  const none = () => SLOTS.map(() => null);
  return {
    async read(sub) {
      const found = all.get(sub);
      if (!found) return null;
      const value = JSON.parse(found.text) as Account | Gone, mark = String(found.mark);
      return "deleted" in value ? { account: null, gone: value, mark } : { account: value, mark };
    },
    async write(sub, account, mark, copy) {
      if (mark === null ? all.has(sub) : !same(sub, mark)) return false;
      const copies: (string | null)[] = copy === "drop" ? none() : [...(all.get(sub)?.copies ?? none())];
      if (copy && copy !== "drop") copies[copy.slot] = JSON.stringify(copy.account);
      all.set(sub, { text: JSON.stringify(account), mark: ++marks, copies });
      return true;
    },
    async forget(sub, gone, mark) {
      if (!same(sub, mark)) return false;
      all.set(sub, { text: JSON.stringify(gone), mark: ++marks, copies: none() });
      return true;
    },
    async remove(sub, mark) { return same(sub, mark) && all.delete(sub); },
    async unused(seen, deleted, most) {
      const old = (x: Account | Gone) => ("deleted" in x ? x.deleted < deleted : x.seen < seen);
      return [...all].filter(([, a]) => old(JSON.parse(a.text) as Account | Gone)).slice(0, most).map(([sub, a]) => ({ sub, mark: String(a.mark) }));
    },
    async copies(sub) {
      return (all.get(sub)?.copies ?? SLOTS.map(() => null)).map((t) => (t ? (JSON.parse(t) as Account) : null));
    },
  };
}
