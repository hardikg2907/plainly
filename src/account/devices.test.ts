import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { mergeProgress } from "./merge-progress";
import { clean, empty, type Progress } from "./progress-data";
import { Browser, compile, serve, type Tab, World } from "./test-browser";

/* Two devices with two tabs each do random things, lose requests and answers, go offline and start over. In the end all of them are equal, and nothing is lost. */

beforeAll(async () => { await compile(); }, 60_000);
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

/** The same numbers for the same seed. */
function random(seed: number) {
  let a = seed * 0x9e3779b1;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const below = (n: number) => Math.floor(next() * n);
  return { chance: (p: number) => next() < p, below, one: <T,>(list: readonly T[]) => list[below(list.length)]! };
}
const IDS = ["one", "two", "three", "four"];
/** What the site shows is what the record has. */
const shown = (tab: Tab) => { const p = tab.code.view(), text = (x: ReturnType<Tab["code"]["get"]>) => JSON.stringify(mergeProgress(clean(x)!, empty())); return text(tab.code.get()) === text(tab.code.clean(p)!) && IDS.every((id) => tab.box(id).text === (p.work[id]?.text ?? "")); };
const same = (p: Progress) => JSON.stringify(mergeProgress(clean(JSON.parse(JSON.stringify(p)))!, empty()));

/** A device knows the time of the server as well as one request can tell it. */
const CLOCK = 3100;
/** What the reader did, and must still be there at the end. */
interface Did { at: number; what: "answer" | "drill" | "lesson" | "text" | "work"; key: string; text: string; tab: Tab }

async function play(seed: number, steps: number) {
  vi.useFakeTimers({ toFake: ["Date"] });
  const world = new World((now) => vi.setSystemTime(now)), server = serve(world), { chance, below, one } = random(seed);
  let calm = false;
  const devices = [0, 1].map(() => {
    const b: Browser = new Browser(world, {
      there: () => 20 + below(calm ? 50 : 3000), back: () => 20 + below(calm ? 50 : 3000), online: true, handle: server.api,
      lose: () => (calm || chance(0.8) ? null : chance(0.5) ? "request" : "answer"),
    });
    b.cookie = `ann ${world.now}`;
    b.skew = below(2_000_000) - 1_000_000;
    b.lag = 1 + below(400);
    return b;
  });
  for (const b of devices) {
    const tab = await b.open();
    for (let i = 0; i < 20 && !tab.code.hasAccount(); i++) await world.during(tab.code.arrive());
    await b.open();
  }
  const wrote = new Map<Browser, Tab>();
  let device = devices[0]!;
  let did: Did[] = [], n = 0;
  const clears: { at: number; texts: boolean }[] = [];
  /** An older file leaves the texts of every device, so each one gives them a new time when it hears of it. */
  const stayed = new Set<string>();
  const text = () => `text number ${++n}.`;
  for (let i = 0; i < steps; i++) {
    // Sometimes nothing passes, so that a page changes before its account part is there.
    if (chance(0.9)) await world.pass(chance(0.3) ? 10 + below(500) : below(chance(0.1) ? 400_000 : 15_000));
    const b = one(devices);
    // Two devices never do something in the very same moment.
    if (b !== device) { await world.pass(1 + below(50)); device = b; }
    const tab = one([...b.tabs]), id = one(IDS), note = (what: Did["what"], key: string, text = "") => did.push({ at: world.now, what, key, text, tab });
    const box = `l-q-${id}`, forget = () => { const now = tab.code.get().drafts[box]?.text; did = did.filter((d) => !(d.what === "text" && d.key === box && d.text === now)); };
    if (tab.hidden && !chance(0.3)) { tab.hide(false); continue; }
    const dice = below(100);
    // A person needs longer than this to go from one tab to another and do something there.
    if ((dice < 72 || (dice >= 94 && dice < 97)) && wrote.get(b) !== tab) { await world.pass(b.lag + 100); wrote.set(b, tab); }
    if (dice < 35) {
      const next = text();
      forget();
      tab.code.saveDraft(box, { day: "2026-12-30", stage: "write", text: next, set: 0, picks: [], at: 0 });
      note("text", box, next);
    } else if (dice < 45) {
      const answer = text();
      tab.code.finishLesson(id, `q-${id}`, { got: below(4), text: answer }, 3);
      forget();
      tab.code.dropDraft(box);
      note("answer", `q-${id}`, answer);
      note("lesson", id);
    } else if (dice < 49) {
      const box = tab.box(id), next = text(), now = box.text;
      did = did.filter((d) => !(d.what === "work" && d.key === id && d.text === now));
      box.type(next);
      note("work", id, next);
    } else if (dice < 52) {
      const due = tab.code.get().due[`q-${id}`];
      if (due && due.day <= tab.code.dayKey()) { const answer = text(); tab.code.finishCheck(`q-${id}`, below(4), 3, answer); note("answer", `q-${id}`, answer); }
    } else if (dice < 58) { tab.code.finishDrill(id); note("drill", id); }
    else if (dice < 60) tab.code.toggleProject(id, below(3));
    else if (dice < 62) tab.code.saveLink(id, chance(0.3) ? null : `https://a.example/${++n}`);
    else if (dice < 64) tab.code.finishRound(id, [0, 1, 2], below(4));
    else if (dice < 65) { if (chance(0.5)) tab.code.saveRound(id, { step: below(3), picks: [] }); else tab.code.saveGaps(id, "b", { at: below(2), typed: [[text()]], right: [], shown: [] }); }
    else if (dice < 68) tab.code.setPlanDays([below(3), 3 + below(4)]);
    else if (dice < 72) tab.code.saveStep(id, one(["a", "b", "c"]), below(3));
    else if (dice < 80) { b.net.online = !b.net.online; if (b.net.online) for (const t of b.tabs) t.tell("online"); }
    else if (dice < 86) tab.hide();
    else if (dice < 90) tab.reload();
    else if (dice < 94) { if (b.tabs.size > 1) tab.close(); else await b.open(); }
    else if (dice < 97 && i > steps / 3 && i < steps * 0.8) {
      // An older page leaves the texts of drills and builds.
      const undo = chance(0.5), texts = chance(0.7), at = world.now;
      if (!texts) for (const t of devices.flatMap((x) => [...x.tabs])) { const p = t.code.view(); for (const { text } of [...Object.values(p.work), ...Object.values(p.kept).flat()]) stayed.add(text); }
      if (texts) tab.startOver();
      else tab.importAll({ data: tab.code.empty() });
      await world.pass(500 + below(9000));
      if (undo && !tab.closed) tab.undo(); else clears.push({ at, texts });
      wrote.delete(b);
    }
  }
  calm = true;
  for (const b of devices) { b.net.online = true; for (const t of b.tabs) t.hide(false); }
  for (let i = 0; i < 3; i++) for (const b of devices) for (const t of b.tabs) { t.tell("online"); await world.pass(80_000); }

  const account = (await server.progress("ann"))!, all = devices.flatMap((b) => [...b.tabs].map((t) => t.code.view()));
  const cleared = Math.max(0, ...clears.map((c) => c.at)), gone = Math.max(0, ...clears.map((c) => (c.texts ? c.at : 0)));
  const isKept = (name: string, text: string) => account.kept[name]?.some((k) => k.text === text) || account.kept[name]?.length === 5;
  const lost = did.filter((d) => d.at > (d.what === "work" ? gone : cleared) + CLOCK).filter(({ what, key, text }) =>
    what === "answer" ? !account.marks[key]?.some((m) => m.text === text) : what === "lesson" ? !account.lessons[key]?.done : what === "drill" ? !account.drills[key]
      : what === "work" ? account.work[key]?.text !== text && !isKept(`work.${key}`, text) : account.drafts[key]?.text !== text && !isKept(`draft.${key}`, text));
  const twice = Object.values(account.marks).flat().map((m) => m.text).filter((t, i, list) => list.indexOf(t) !== i);
  const old = did.filter((d) => (d.what === "answer" ? d.at < cleared - CLOCK && account.marks[d.key]?.some((m) => m.text === d.text) : d.what === "work" && d.at < gone - CLOCK && !stayed.has(d.text) && (account.work[d.key]?.text === d.text || account.kept[`work.${d.key}`]?.some((k) => k.text === d.text))));
  return { lost: lost.map(({ tab: _, ...d }) => ({ ...d, cleared })), twice, old: old.length, equal: all.every((p) => same(p) === same(account)), shown: devices.every((b) => [...b.tabs].every(shown)), kinds: devices.flatMap((b) => [...b.tabs].map((t) => t.code.useAccount()?.kind)), did: did.length, all, account };
}

const RUNS = Number(process.env.RUNS ?? 12), FIRST = Number(process.env.FIRST ?? 1);
it("ends with the same progress everywhere, and nothing is lost", async () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  const refused = vi.spyOn(console, "warn").mockImplementation(() => {});
  let did = 0;
  for (let seed = FIRST; seed < FIRST + RUNS; seed++) {
    const end = await play(seed, 120);
    did += end.did;
    expect({ seed, lost: end.lost, twice: end.twice, old: end.old, equal: end.equal, shown: end.shown, kinds: [...new Set(end.kinds)] }).toEqual({ seed, lost: [], twice: [], old: 0, equal: true, shown: true, kinds: ["saved"] });
  }
  expect(did).toBeGreaterThan(RUNS * 20);
  expect(refused).not.toHaveBeenCalled();
}, 60_000 + RUNS * 5000);
