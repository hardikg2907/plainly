import { dayKey } from "@/lib/dates";
import { clean, type Progress } from "@/lib/store";
import { LESSONS } from "@/content/lessons";

export const MAX_BYTES = 2 * 1024 * 1024;
export type Read = { ok: true; data: Progress } | { ok: false; why: string };

export async function readBackup(file: File): Promise<Read> {
  if (file.size > MAX_BYTES) return { ok: false, why: "This file is larger than 2 MB, so it is not a Plainly file. Nothing changed." };
  try {
    const data = clean(JSON.parse(await file.text()));
    return data ? { ok: true, data } : { ok: false, why: "This file does not come from Plainly. Nothing changed." };
  } catch {
    return { ok: false, why: "This file can’t be read. Choose the .json file that you exported here. Nothing changed." };
  }
}

export function download(p: Progress) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `plainly-progress-${dayKey()}.json`;
  a.click();
  // Some browsers read the file after the click returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const contents = (p: Progress) => ({
  lessons: LESSONS.filter((l) => p.lessons[l.id]?.done).length,
  answers: Object.values(p.day0).filter((t) => t.trim()).length + Object.values(p.marks).reduce((n, m) => n + m.length, 0),
  days: p.activeDays.length,
});
