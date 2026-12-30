import type { Kept } from "@/account/progress-data";
import { allKept } from "@/account/state";
import { dayKey } from "@/lib/dates";
import { LOGIN } from "@/lib/login";
import { notify } from "@/lib/notice";
import { clean, get, type Progress } from "@/lib/store";
import type { Read } from "./backup";
import { isBound, savedTexts, type Texts } from "./texts";

/* The file of an export and an import. It loads only when the reader wants one. */

/** A browser saves about 5 million characters, and one can take 3 bytes. The rest is for the spaces and signs of the file. */
export const MAX_BYTES = 20 * 1024 * 1024;
const MAX_TEXT = 20_000, NAME = /^[a-z0-9-]{1,40}(\.[a-z0-9-]{1,40}){0,5}$/;

type Written = string | [start: string, text: string];
function pair(saved: string): Written {
  try {
    const x = JSON.parse(saved) as unknown;
    return Array.isArray(x) && typeof x[0] === "string" && typeof x[1] === "string" ? [x[0], x[1]] : saved;
  } catch {
    return saved;
  }
}
/** The field `texts` of the file: "work.<id>" for a text, and "kept.<name>.<n>" for one that another device replaced. */
export function textsForFile() {
  const all: Record<string, Written> = {};
  for (const [id, saved] of savedTexts()) all[`work.${id}`] = isBound(id) ? pair(saved) : saved;
  if (LOGIN) for (const [name, list] of Object.entries(allKept())) list.forEach((k, i) => { all[`kept.${name}.${i + 1}`] = k.on === undefined ? k.text : [k.on, k.text]; });
  return all;
}

/** Reads that field, and drops anything that does not fit. Nothing for a file from before it. */
async function readTexts(x: unknown, { gaps }: Progress) {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return {};
  const texts: Texts = new Map(), kept: Record<string, Kept[]> = {};
  for (const [key, v] of Object.entries(x)) {
    const [on, text] = (Array.isArray(v) ? v : [undefined, v]).map((t: unknown) => (typeof t === "string" ? t.slice(0, MAX_TEXT) : undefined));
    const [, id = ""] = /^work\.(.+)$/.exec(key) ?? [], [, name = ""] = /^kept\.((?:draft|work)\..+)\.\d+$/.exec(key) ?? [];
    if (text === undefined || !NAME.test(id || name)) continue;
    // The record gives each one its time.
    if (name) (kept[name] ??= []).push({ text, at: 1, ...(on === undefined ? {} : { on }) });
    else if (!isBound(id)) texts.set(id, text);
    else {
      // The first files had only the text, and its box shows it only together with the code that it began from.
      const [lesson = "", step = ""] = id.split(".");
      texts.set(id, JSON.stringify([on ?? await import("@/lesson/first-code").then((m) => m.firstCode(lesson, step, gaps[lesson]?.[step])) ?? "", text]));
    }
  }
  return { texts, kept };
}

export async function read(file: File): Promise<Read> {
  if (file.size > MAX_BYTES) return { ok: false, why: "This file is larger than 20 MB, so it is not a Plainly file. Nothing changed. Choose the .json file that you exported here." };
  try {
    const saved = JSON.parse(await file.text()) as { texts?: unknown } | null, data = clean(saved);
    return data ? { ok: true, data, ...await readTexts(saved!.texts, data) } : { ok: false, why: "This file does not come from Plainly. Nothing changed. Choose the .json file that you exported here." };
  } catch {
    return { ok: false, why: "This file can’t be read. Nothing changed. Choose the .json file that you exported here." };
  }
}

export function save() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ ...get(), texts: textsForFile() }, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `plainly-progress-${dayKey()}.json`;
  a.click();
  // Some browsers read the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  notify(`Exported. The file is called ${a.download}.`);
}
