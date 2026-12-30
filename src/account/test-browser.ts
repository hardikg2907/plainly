import { build, type Rolldown } from "vite";
import { createApi } from "../../server/api";
import { memoryAccounts } from "../../server/memory";
import type { Auth } from "../../server/types";
import type { Progress } from "./progress-data";

/* Real tabs for the tests: each one runs its own copy of the code, with its own memory, and shares the storage and the lock with the other tabs of its browser. All of them share one clock that the test moves. */

export type Code = typeof import("@/lib/store") & typeof import("./state") & typeof import("./kept") & Pick<typeof import("./sync"), "start" | "heldFor" | "inPast"> & typeof import("./actions") & Pick<typeof import("@/progress/backup"), "replaceEverything" | "readBackup"> & Pick<typeof import("@/progress/file"), "textsForFile"> & { view: () => Progress } & Pick<typeof import("@/drills/draft"), "useDraft"> & Pick<typeof import("@/progress/seen"), "readSeen" | "freshLesson"> & Pick<typeof import("@/streak/shown"), "isEarned" | "markShown"> & Pick<typeof import("@/lib/dates"), "dayKey"> & Pick<typeof import("@/build/links"), "saveLink">;

const FILES = ["@/lib/store", "@/account/state", "@/account/kept", "@/account/actions"];
const ENTRY = `${FILES.map((f) => `export * from "${f}";`).join("\n")}
export { start, heldFor, inPast } from "@/account/sync";
export { view } from "@/account/record";
export { useDraft } from "@/drills/draft";
export { readBackup, replaceEverything } from "@/progress/backup";
export { textsForFile } from "@/progress/file";
export { readSeen, freshLesson } from "@/progress/seen";
export { isEarned, markShown } from "@/streak/shown";
export { dayKey } from "@/lib/dates";
export { saveLink } from "@/build/links";`;
/** Enough of the content for the counts. */
const OUTLINE = `export const LESSON_LIST = ["one", "two", "three", "four"].map((id) => ({ id, chapter: "c", title: id, question: "q-" + id, steps: ["a", "b", "c", "d"].map((s) => ({ id: s })) }));
export const CHAPTER_LIST = [], DRILL_LIST = [], PROJECT_LIST = [], HIDDEN_LESSONS = [], HIDDEN_DRILLS = [];
export const lessonLine = (id) => LESSON_LIST.find((l) => l.id === id);`;

/** Enough of React for a hook outside of a page. `box` keeps the state of one text. */
let box: { cells: unknown[]; n: number; effects: (() => unknown)[] } | null = null;
const REACT = {
  useSyncExternalStore: (_: unknown, get: () => unknown) => get(),
  useState: (first: unknown) => {
    const mine = box, value = typeof first === "function" ? (first as () => unknown)() : first;
    if (!mine) return [value, () => {}];
    const n = mine.n++;
    if (!(n in mine.cells)) mine.cells[n] = value;
    return [mine.cells[n], (next: unknown) => { mine.cells[n] = next; }];
  },
  useEffect: (f: () => unknown) => { box?.effects.push(f); },
  useEffectEvent: (f: unknown) => f,
};
/** The names that each tab has for itself. */
const OWN = ["window", "document", "localStorage", "navigator", "location", "fetch", "setTimeout", "clearTimeout", "addEventListener", "removeEventListener", "Date", "performance", "AbortSignal", "requestIdleCallback", "Storage", "StorageEvent", "dispatchEvent"] as const;
let code: Promise<(own: unknown[]) => Code> | null = null;
export const compile = () => code ??= (async () => {
  const out = await build({
    configFile: false, logLevel: "error", publicDir: false,
    root: new URL("../..", import.meta.url).pathname,
    resolve: { alias: { "@": new URL("..", import.meta.url).pathname.replace(/\/$/, "") } },
    define: { "import.meta.env.VITE_LOGIN": '"on"' },
    plugins: [{
      name: "test-entry", enforce: "pre",
      resolveId: (id) => (id.endsWith("test-entry") ? "\0entry" : /content\/outline$/.test(id) ? "\0outline" : id.endsWith("lesson/first-code") ? "\0code" : /^react(\/|$)|^react-dom/.test(id) ? { id, external: true } : null),
      load: (id) => (id === "\0entry" ? ENTRY : id === "\0outline" ? OUTLINE : id === "\0code" ? "export const firstCode = async () => undefined;" : null),
    }],
    build: { write: false, minify: false, target: "esnext", lib: { entry: "test-entry", formats: ["cjs"] }, rolldownOptions: { output: { codeSplitting: false } } },
  }) as Rolldown.RolldownOutput[];
  const text = out[0]!.output[0].code, run = new Function("exports", "require", ...OWN, text), require = () => REACT;
  return (own) => { const exports = {} as Code; run(exports, require, ...own); return exports; };
})();

interface Job { at: number; n: number; work: () => void }
/** The shared clock. Nothing happens until a test moves it. */
export class World {
  now = Date.UTC(2026, 11, 30, 9);
  #jobs: Job[] = [];
  #n = 0;
  /** `tell` gets each new time, for code that runs outside the tabs. */
  constructor(readonly tell: (now: number) => void = () => {}) { tell(this.now); }
  later(ms: number, work: () => void) {
    const job = { at: this.now + Math.max(0, ms), n: ++this.#n, work };
    this.#jobs.push(job);
    return () => { this.#jobs = this.#jobs.filter((j) => j !== job); };
  }
  /** Lets every promise go on. */
  settle = () => new Promise<void>((done) => setImmediate(() => setImmediate(done)));
  async pass(ms: number) {
    const until = this.now + ms;
    let many = 0;
    await this.settle();
    for (;;) {
      if (++many > 20_000 + ms / 10) throw new Error("The tabs never come to rest.");
      const next = this.#jobs.reduce<Job | null>((a, b) => (!a || b.at < a.at || (b.at === a.at && b.n < a.n) ? b : a), null);
      if (!next || next.at > until) break;
      this.#jobs = this.#jobs.filter((j) => j !== next);
      this.#to(Math.max(this.now, next.at));
      next.work();
      await this.settle();
    }
    this.#to(until);
  }
  #to(now: number) { this.now = now; this.tell(now); }
  /** For work that waits for the clock. */
  async during<T>(work: Promise<T>, step = 500): Promise<T> {
    let over = false;
    void work.then(() => { over = true; }, () => { over = true; });
    for (let i = 0; i < 1000 && !over; i++) { await this.settle(); if (!over) await this.pass(step); }
    if (!over) throw new Error("This never ends.");
    return work;
  }
}

/** The real server with a store in memory. The cookie of a browser is "<person> <time of the login>". */
export function serve(world: World) {
  const accounts = memoryAccounts();
  const auth: Auth = {
    handle: async () => Response.json({ success: true, url: "https://accounts.google.com/o" }),
    signOut: () => new Headers(),
    session: async (r) => { const [sub, since] = (r.headers.get("cookie") ?? "").split(" "); return sub && since ? { sub, email: `${sub}@example.com`, since: Number(since), headers: new Headers() } : null; },
  };
  const api = createApi({ auth, accounts, origin: "https://plainly.test", now: () => world.now });
  return { accounts, api, progress: async (sub: string) => (await accounts.read(sub))?.account?.progress ?? null };
}

export interface Net {
  /** Milliseconds until the server has the request, and until the browser has the answer. */
  there: () => number;
  back: () => number;
  online: boolean;
  lose: () => "request" | "answer" | null;
  handle: (r: Request) => Promise<Response>;
}
const failure = () => new TypeError("Failed to fetch");

export class Browser {
  readonly data = new Map<string, string>();
  readonly tabs = new Set<Tab>();
  /** What was sent, the newest last. */
  readonly sent: { method: string; path: string; body: { v: number; tag: string; changes: Progress; base: Record<string, number> } | null; keepalive: boolean; at: number }[] = [];
  /** How far the clock of this computer is ahead. */
  skew = 0;
  /** The time until another tab hears of a change. */
  lag = 1;
  blocked = false;
  locks = true;
  #locks = new Map<string, (() => void)[]>();
  cookie = "";
  constructor(readonly world: World, readonly net: Net) {}

  async open() {
    const tab = new Tab(this, await compile());
    this.tabs.add(tab);
    await this.world.settle();
    return tab;
  }
  save(from: Tab, key: string, value: string | null) {
    if (this.blocked) throw new DOMException("blocked", "SecurityError");
    if ((this.data.get(key) ?? null) === value) return;
    if (value === null) this.data.delete(key);
    else this.data.set(key, value);
    for (const tab of this.tabs) if (tab !== from) this.world.later(this.lag, () => { if (!tab.closed) tab.tell("storage", { key, newValue: value }); });
  }
  /** A page that is gone gives the lock back. */
  lock = async <T,>(name: string, work: () => Promise<T>, gone: Promise<T>): Promise<T> => {
    const waiting = this.#locks.get(name);
    if (waiting) await new Promise<void>((go) => waiting.push(go));
    else this.#locks.set(name, []);
    try {
      return await Promise.race([Promise.resolve(work()), gone]);
    } finally {
      const next = this.#locks.get(name)!.shift();
      if (next) next();
      else this.#locks.delete(name);
    }
  };
  async request(alive: () => boolean, path: string, init: RequestInit = {}) {
    const { world, net } = this, sleep = (ms: number) => new Promise<void>((done) => world.later(ms, done));
    const body = typeof init.body === "string" ? init.body : undefined;
    this.sent.push({ method: init.method ?? "GET", path, body: body ? JSON.parse(body) as (typeof this.sent)[number]["body"] : null, keepalive: Boolean(init.keepalive), at: world.now });
    if (!net.online) throw failure();
    const lost = net.lose(), headers = new Headers(init.headers);
    headers.set("cookie", this.cookie);
    if (init.method && init.method !== "GET") headers.set("origin", "https://plainly.test");
    await sleep(net.there());
    if (lost === "request") throw failure();
    const answer = await net.handle(new Request(`https://plainly.test${path}`, { method: init.method, headers, body }));
    await sleep(net.back());
    // A closed page never hears the answer.
    if (!alive()) return new Promise<Response>(() => {});
    if (lost === "answer" || !net.online) throw failure();
    return answer;
  }
}

export class Tab {
  closed = false;
  hidden = false;
  reloads = 0;
  went: string | null = null;
  code: Code;
  #targets = { window: new EventTarget(), document: new EventTarget() };
  #compiled: (own: unknown[]) => Code;
  #life = 0;
  #leave = () => {};
  constructor(readonly browser: Browser, compiled: (own: unknown[]) => Code) {
    this.#compiled = compiled;
    this.code = this.#run();
  }
  tell(type: string, more: object = {}) { this.#targets[type === "visibilitychange" ? "document" : "window"].dispatchEvent(Object.assign(new Event(type), more)); }
  hide(on = true) { this.hidden = on; this.tell("visibilitychange"); }
  close() { this.hide(); this.tell("pagehide"); this.closed = true; this.browser.tabs.delete(this); this.#leave(); }
  /** An open box for a text, as the drills and the builds have it. */
  box(id: string, first = "", bound = false) {
    const { code } = this, mine = { cells: [] as unknown[], n: 0, effects: [] as (() => unknown)[] };
    const hook = () => { mine.n = 0; mine.effects = []; box = mine; try { return code.useDraft(id, first, bound); } finally { box = null; } };
    hook();
    mine.effects.forEach((f) => f());
    return { get text() { return hook()[0]; }, type: (text: string) => hook()[1](text) };
  }
  /** The undo of the last one of these two. */
  undo = () => {};
  startOver() { this.importAll({ data: this.code.empty(), texts: new Map() }); }
  importAll(file: Parameters<Code["replaceEverything"]>[0]) { this.undo = this.code.replaceEverything(file).undo; }
  /** The page loads again, with an empty memory. */
  reload() { this.reloads++; this.#leave(); this.#targets = { window: new EventTarget(), document: new EventTarget() }; this.code = this.#run(); }

  #run(): Code {
    const { browser } = this, { world, data } = browser, targets = this.#targets, life = ++this.#life;
    const gone = new Promise<never>((_, no) => { this.#leave = () => no(new Error("gone")); });
    gone.catch(() => {});
    const alive = () => !this.closed && this.#life === life;
    const listen = (target: EventTarget) => ({ addEventListener: target.addEventListener.bind(target), removeEventListener: target.removeEventListener.bind(target) });
    const self = this;
    class Storage {
      getItem(key: string) { if (browser.blocked) throw new DOMException("blocked", "SecurityError"); return data.get(key) ?? null; }
      setItem(key: string, value: string) { if (alive()) browser.save(self, key, String(value)); }
      removeItem(key: string) { if (alive()) browser.save(self, key, null); }
    }
    class StorageEvent extends Event { key: string | null; constructor(type: string, more: { key: string }) { super(type); this.key = more.key; } }
    const storage = new Proxy(new Storage(), { ownKeys: () => [...data.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
    const time = () => world.now + browser.skew;
    class Clock extends Date {
      constructor(...a: unknown[]) { super(...(a.length ? a : [time()]) as [number]); }
      static override now = time;
    }
    const stops = new Map<number, () => void>();
    let id = 0;
    const later = (work: () => void, ms = 0) => { const n = ++id; stops.set(n, world.later(ms, () => { if (alive()) work(); })); return n; };
    const location = { reload: () => { if (alive()) world.later(5, () => { if (alive()) this.reload(); }); }, assign: (to: URL) => { this.went = String(to); }, origin: "https://plainly.test", pathname: "/course" };
    const window = { ...listen(targets.window), localStorage: storage, setTimeout: later, clearTimeout: (n: number) => stops.get(n)?.() };
    const document = { ...listen(targets.document), get hidden() { return self.hidden; }, readyState: "complete" };
    const navigator = { get onLine() { return browser.net.online; }, ...(browser.locks ? { locks: { request: (name: string, work: () => Promise<unknown>) => browser.lock(name, work, gone) } } : {}) };
    const fetch = (path: string, init?: RequestInit) => browser.request(alive, path, init);
    const own = { window, document, localStorage: storage, navigator, location, fetch, setTimeout: later, clearTimeout: window.clearTimeout, ...listen(targets.window), Date: Clock, performance: { now: () => world.now }, AbortSignal: { timeout: () => undefined }, requestIdleCallback: undefined, Storage, StorageEvent, dispatchEvent: targets.window.dispatchEvent.bind(targets.window) };
    const code = this.#compiled(OWN.map((name) => own[name]));
    code.watchAccount();
    return code;
  }
}
